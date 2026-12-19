'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  createAsaasSellerAccount, getAsaasSellerStatus, uploadAsaasSellerDocument, type AsaasSellerStatus,
} from '@/lib/api';

const statusTexts: Record<AsaasSellerStatus['state'], string> = {
  unconfigured: 'Conta de recebimento ainda não cadastrada',
  initializing: 'Cadastro em processamento. Atualize o status em alguns segundos.',
  needs_support: 'O cadastro precisa ser conferido. Entre em contato com o suporte da loja.',
  pending: 'Cadastro ou verificação pendente',
  approved: 'Cadastro aprovado pelo Asaas',
};
const buttonClass = 'rounded-xl bg-indigo-600 px-3 py-2 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-60';
const inputClass = 'mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm';
const documentTitles = new Map([
  ['IDENTIFICATION', 'Documento de identificação do titular ou responsável legal'],
  ['IDENTIFICATION_SELFIE', 'Selfie do titular ou responsável legal'],
  ['SOCIAL_CONTRACT', 'Contrato social'],
  ['MEI_CERTIFICATE', 'Certificado de MEI (CCMEI)'],
  ['ENTREPRENEUR_REQUIREMENT', 'Requerimento de Empresário'],
]);
const documentStatuses = new Map([
  ['NOT_SENT', 'Aguardando envio'],
  ['PENDING', 'Pendente'],
  ['AWAITING_APPROVAL', 'Em análise'],
  ['REJECTED', 'Reprovado pelo Asaas'],
  ['APPROVED', 'Aprovado'],
]);
const fields = [
  ['name', 'Nome completo ou razão social', 150],
  ['cpfCnpj', 'CPF ou CNPJ', 18],
  ['mobilePhone', 'Celular com DDD', 16],
  ['postalCode', 'CEP', 9],
  ['address', 'Logradouro', 150],
  ['addressNumber', 'Número', 30],
  ['province', 'Bairro', 100],
  ['complement', 'Complemento (opcional)', 100],
] as const;

export function SellerPayoutCard() {
  const [status, setStatus] = useState<AsaasSellerStatus>();
  const [open, setOpen] = useState(false);
  const [company, setCompany] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const refresh = useCallback(async (signal?: AbortSignal) => {
    setBusy(true);
    setError(undefined);
    try {
      const result = await getAsaasSellerStatus(signal);
      if (!signal?.aborted) setStatus(result);
    } catch (cause) {
      if (!signal?.aborted) setError(cause instanceof Error ? cause.message : 'Não foi possível consultar a conta.');
    } finally {
      if (!signal?.aborted) setBusy(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void refresh(controller.signal);
    return () => controller.abort();
  }, [refresh]);

  async function register(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const value = (name: string) => String(form.get(name) ?? '').trim();
    setBusy(true);
    setError(undefined);
    try {
      setStatus(await createAsaasSellerAccount({
        name: value('name'), cpfCnpj: value('cpfCnpj'), mobilePhone: value('mobilePhone'),
        incomeValue: Number(value('incomeValue')),
        postalCode: value('postalCode'), address: value('address'), addressNumber: value('addressNumber'),
        province: value('province'), complement: value('complement') || undefined,
        ...(company ? { companyType: value('companyType') } : { birthDate: value('birthDate') }),
      }));
      setOpen(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível iniciar o cadastro.');
    } finally {
      setBusy(false);
    }
  }

  async function upload(event: FormEvent<HTMLFormElement>, id: string) {
    event.preventDefault();
    const file = new FormData(event.currentTarget).get('file');
    if (!(file instanceof File) || !file.size || file.size > 5 * 1024 * 1024) {
      setError('Selecione um documento de até 5 MB.');
      return;
    }
    setBusy(true);
    setError(undefined);
    try {
      await uploadAsaasSellerDocument(id, file);
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível enviar o documento.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="seller-payout-title" className="min-w-0 space-y-4 rounded-3xl border border-border bg-input p-5 shadow-sm">
      <div>
        <h2 id="seller-payout-title" className="text-sm font-bold">Conta de recebimento Asaas</h2>
        <p className="mt-1 text-xs text-muted-foreground">Cadastre o titular e acompanhe a verificação da conta de recebimento.</p>
      </div>
      <p role="status" className="text-xs font-semibold">
        {busy ? 'Processando…' : status ? statusTexts[status.state] : 'Status indisponível'}
      </p>
      {error && <p role="alert" className="text-xs text-red-700 dark:text-red-300">{error}</p>}
      {status?.state === 'pending' && !status.documents?.length && (
        <p className="text-xs text-muted-foreground">Se receber um e-mail de ativação do Asaas, siga as instruções e atualize o status aqui.</p>
      )}
      {status?.bankStatus === 'PENDING' && (
        <p className="text-xs text-muted-foreground">O Asaas ainda indica dados bancários pendentes.</p>
      )}
      {status?.documents?.map(document => {
        const title = documentTitles.get(document.type ?? '') ?? 'Documento solicitado pelo Asaas';
        const statusText = documentStatuses.get(document.status);
        const external = /acesse (?:nosso|o) aplicativo|link de onboarding/i.test(document.description ?? '');

        return (
          <div key={document.id} className="space-y-2 rounded-xl border border-border p-3 text-sm">
            <h3 className="font-semibold">{title}</h3>
            {statusText && <p className="text-xs font-medium">{statusText}</p>}
            {!external && document.description && <p className="text-xs text-muted-foreground">{document.description}</p>}
            {document.onboardingUrl ? (
              <a href={document.onboardingUrl} target="_blank" rel="noreferrer" className="font-semibold underline">
                Abrir verificação do Asaas
              </a>
            ) : external ? (
              <p className="text-xs text-muted-foreground">
                Envie pela conta de recebimento no aplicativo Asaas ou pelo link de verificação recebido do Asaas.
                Depois, clique em Atualizar status.
              </p>
            ) : document.upload ? (
              <form onSubmit={event => void upload(event, document.id)} className="space-y-2">
                <p className="text-xs text-muted-foreground">Escolha um arquivo PDF, JPG ou PNG de até 5 MB.</p>
                <div className="flex flex-wrap gap-2">
                  <input type="file" name="file" aria-label={title} accept="application/pdf,image/jpeg,image/png" required />
                  <button className={buttonClass} disabled={busy}>Enviar documento</button>
                </div>
              </form>
            ) : null}
          </div>
        );
      })}
      {open && status?.state === 'unconfigured' && (
        <form onSubmit={event => void register(event)} className="space-y-4">
          <fieldset disabled={busy} className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-semibold">
              Tipo de titular
              <select className={inputClass} value={company ? 'company' : 'person'} onChange={event => setCompany(event.target.value === 'company')}>
                <option value="person">Pessoa física</option>
                <option value="company">Pessoa jurídica</option>
              </select>
            </label>
            {company ? (
              <label className="text-xs font-semibold">Tipo de empresa
                <select className={inputClass} name="companyType" required defaultValue="">
                  <option value="" disabled>Selecione</option>
                  <option value="MEI">MEI</option>
                  <option value="LIMITED">Sociedade limitada</option>
                  <option value="INDIVIDUAL">Empresário individual</option>
                  <option value="ASSOCIATION">Associação</option>
                </select>
              </label>
            ) : (
              <label className="text-xs font-semibold">Data de nascimento
                <input className={inputClass} name="birthDate" type="date" required />
              </label>
            )}
            {fields.map(([name, label, max]) => (
              <label key={name} className="text-xs font-semibold">{label}
                <input className={inputClass} name={name} maxLength={max} required={name !== 'complement'} />
              </label>
            ))}
            <label className="text-xs font-semibold">{company ? 'Faturamento mensal (R$)' : 'Renda mensal (R$)'}
              <input className={inputClass} name="incomeValue" type="number" min="0.01" step="0.01" required />
            </label>
          </fieldset>
          <p className="text-xs text-muted-foreground">Os dados acima e o e-mail do seu perfil serão enviados ao Asaas para abrir e verificar a subconta.</p>
          <button className={buttonClass} disabled={busy}>Criar conta de recebimento</button>
        </form>
      )}
      <div className="flex flex-wrap gap-2">
        {status?.state === 'unconfigured' && (
          <button type="button" className={buttonClass} disabled={busy} onClick={() => setOpen(!open)}>
            {open ? 'Fechar cadastro' : 'Cadastrar conta de recebimento'}
          </button>
        )}
        <button type="button" disabled={busy} onClick={() => void refresh()}
          className="rounded-xl border border-border px-3 py-2 text-xs font-semibold hover:bg-muted disabled:opacity-60">
          Atualizar status
        </button>
      </div>
    </section>
  );
}
