'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { TbArrowLeft, TbBriefcase, TbBuilding, TbCircleCheck, TbLoader2, TbMessage, TbPalette, TbSend, TbCategory } from 'react-icons/tb';
import { submitPartnershipRequest, type PartnerType } from '@/lib/api';
import { useAuth } from '@/context/auth-context';
import { EcommerceNavbar } from '@/components/navbar';
import { openJivoChat } from '@/lib/jivo';
import { cn } from '@/lib/utils';

const MESSAGE_MAX = 3000;

const partnerTypes: { value: PartnerType; label: string; description: string; icon: typeof TbPalette }[] = [
  { value: 'creator', label: 'Criador UGC', description: 'Quero vender minhas criações', icon: TbPalette },
  { value: 'brand', label: 'Marca / Empresa', description: 'Quero divulgar ou licenciar', icon: TbBuilding },
  { value: 'agency', label: 'Agência', description: 'Represento criadores ou marcas', icon: TbBriefcase },
  { value: 'other', label: 'Outro', description: 'Outro tipo de parceria', icon: TbCategory },
];

const steps = [
  { title: 'Envio da proposta', text: 'Você descreve a parceria e deixa um contato.' },
  { title: 'Análise da equipe', text: 'A proposta entra na fila e é avaliada pela equipe.' },
  { title: 'Retorno', text: 'Entramos em contato pelo e-mail ou telefone informado.' },
];

const fieldClass =
  'h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground shadow-xs transition-colors placeholder:text-muted-foreground/70 focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30 disabled:opacity-60';

function Field({ label, hint, optional, children }: { label: string; hint?: string; optional?: boolean; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="flex items-baseline justify-between text-[13px] font-medium text-foreground">
        {label}
        {optional && <span className="text-xs font-normal text-muted-foreground">Opcional</span>}
      </span>
      {children}
      {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
    </label>
  );
}

export default function PartnershipsPage() {
  const { user } = useAuth();
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string>();
  const [partnerType, setPartnerType] = useState<PartnerType>('creator');
  const [messageLength, setMessageLength] = useState(0);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;

    const fields = new FormData(event.currentTarget);
    setSending(true);
    setError(undefined);
    try {
      await submitPartnershipRequest({
        name: String(fields.get('name') ?? '').trim(),
        email: String(fields.get('email') ?? '').trim(),
        phone: String(fields.get('phone') ?? '').trim(),
        link: String(fields.get('link') ?? '').trim(),
        message: String(fields.get('message') ?? '').trim(),
        partner_type: partnerType,
      });
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível enviar a proposta.');
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <EcommerceNavbar hideSubnav />
      <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
        <Link
          href="/client/home"
          className="inline-flex items-center gap-1.5 text-[13px] text-muted-foreground transition-colors hover:text-foreground"
        >
          <TbArrowLeft aria-hidden="true" className="size-3.5" />
          Voltar para a loja
        </Link>

        <header className="mt-3 border-b border-border pb-5">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Proposta de parceria</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Preencha os dados abaixo para enviar sua proposta. A equipe analisa cada pedido e retorna pelo contato informado.
          </p>
        </header>

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
          {sent ? (
            <section className="rounded-lg border border-border bg-card p-8 text-center text-card-foreground">
              <TbCircleCheck aria-hidden="true" className="mx-auto size-10 text-emerald-600 dark:text-emerald-400" />
              <h2 className="mt-4 text-lg font-semibold">Proposta enviada</h2>
              <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
                Recebemos sua proposta. Ela já está na fila de análise e você será contatado pelo e-mail informado.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => { setSent(false); setMessageLength(0); }}
                  className="h-9 cursor-pointer rounded-md border border-border bg-background px-4 text-sm font-medium transition-colors hover:bg-muted"
                >
                  Enviar outra proposta
                </button>
                <Link
                  href="/client/home"
                  className="inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                >
                  Voltar para a loja
                </Link>
              </div>
            </section>
          ) : (
            <form onSubmit={handleSubmit} className="rounded-lg border border-border bg-card text-card-foreground">
              <fieldset disabled={sending} className="divide-y divide-border">
                <section className="space-y-3 p-5 sm:p-6">
                  <div>
                    <h2 className="text-sm font-semibold">Tipo de parceria</h2>
                    <p className="text-xs text-muted-foreground">Escolha a opção que melhor descreve você.</p>
                  </div>
                  <div role="radiogroup" aria-label="Tipo de parceria" className="grid gap-2 sm:grid-cols-2">
                    {partnerTypes.map((type) => {
                      const checked = partnerType === type.value;
                      return (
                        <label
                          key={type.value}
                          className={cn(
                            'flex cursor-pointer items-start gap-3 rounded-md border px-3 py-2.5 transition-colors',
                            checked ? 'border-primary bg-primary/5' : 'border-border hover:bg-muted/60',
                          )}
                        >
                          <input
                            type="radio"
                            name="partner_type"
                            value={type.value}
                            checked={checked}
                            onChange={() => setPartnerType(type.value)}
                            className="sr-only"
                          />
                          <type.icon
                            aria-hidden="true"
                            className={cn('mt-0.5 size-4 shrink-0', checked ? 'text-primary' : 'text-muted-foreground')}
                          />
                          <span className="min-w-0">
                            <span className="block text-[13px] font-medium">{type.label}</span>
                            <span className="block text-xs text-muted-foreground">{type.description}</span>
                          </span>
                          <span
                            aria-hidden="true"
                            className={cn(
                              'ml-auto mt-0.5 size-4 shrink-0 rounded-full border',
                              checked ? 'border-[5px] border-primary' : 'border-input',
                            )}
                          />
                        </label>
                      );
                    })}
                  </div>
                </section>

                <section className="space-y-4 p-5 sm:p-6">
                  <div>
                    <h2 className="text-sm font-semibold">Dados de contato</h2>
                    <p className="text-xs text-muted-foreground">Usaremos esses dados apenas para responder à proposta.</p>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Nome">
                      <input name="name" autoComplete="name" required maxLength={120} defaultValue={user?.username ?? ''} className={fieldClass} />
                    </Field>
                    <Field label="E-mail">
                      <input name="email" type="email" autoComplete="email" required maxLength={254} defaultValue={user?.email ?? ''} className={fieldClass} />
                    </Field>
                    <Field label="Telefone / WhatsApp" optional>
                      <input name="phone" type="tel" autoComplete="tel" maxLength={120} placeholder="(00) 00000-0000" className={fieldClass} />
                    </Field>
                    <Field label="Site ou rede social" optional>
                      <input name="link" type="url" inputMode="url" maxLength={300} placeholder="https://" className={fieldClass} />
                    </Field>
                  </div>
                </section>

                <section className="space-y-4 p-5 sm:p-6">
                  <div>
                    <h2 className="text-sm font-semibold">Proposta</h2>
                    <p className="text-xs text-muted-foreground">
                      Descreva o que você oferece, o que espera da parceria e qualquer número que ajude na análise.
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <textarea
                      name="message"
                      rows={7}
                      required
                      maxLength={MESSAGE_MAX}
                      aria-label="Proposta de parceria"
                      onChange={(e) => setMessageLength(e.target.value.length)}
                      className={cn(fieldClass, 'h-auto resize-y py-2 leading-6')}
                    />
                    <p className="text-right text-xs tabular-nums text-muted-foreground">
                      {messageLength}/{MESSAGE_MAX}
                    </p>
                  </div>
                </section>
              </fieldset>

              <footer className="flex flex-col-reverse gap-3 border-t border-border bg-muted/40 px-5 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <p role={error ? 'alert' : undefined} className={cn('text-xs', error ? 'text-red-700 dark:text-red-300' : 'text-muted-foreground')}>
                  {error ?? 'Todos os campos sem “Opcional” são obrigatórios.'}
                </p>
                <button
                  type="submit"
                  disabled={sending}
                  className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {sending ? <TbLoader2 aria-hidden="true" className="size-4 animate-spin" /> : <TbSend aria-hidden="true" className="size-4" />}
                  {sending ? 'Enviando…' : 'Enviar proposta'}
                </button>
              </footer>
            </form>
          )}

          <aside className="space-y-4">
            <section className="rounded-lg border border-border bg-card p-5 text-card-foreground">
              <h2 className="text-sm font-semibold">Como funciona</h2>
              <ol className="mt-4 space-y-4">
                {steps.map((step, index) => (
                  <li key={step.title} className="flex gap-3">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full border border-border text-xs font-medium tabular-nums text-muted-foreground">
                      {index + 1}
                    </span>
                    <span>
                      <span className="block text-[13px] font-medium">{step.title}</span>
                      <span className="block text-xs leading-5 text-muted-foreground">{step.text}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </section>
            <section className="rounded-lg border border-border bg-card p-5 text-card-foreground">
              <h2 className="text-sm font-semibold">Ficou com dúvida?</h2>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">Fale com o suporte antes de enviar a proposta.</p>
              <button
                type="button"
                onClick={() => openJivoChat()}
                className="mt-3 inline-flex h-8 w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-border bg-background text-[13px] font-medium transition-colors hover:bg-muted"
              >
                <TbMessage aria-hidden="true" className="size-3.5" />
                Abrir suporte
              </button>
            </section>
          </aside>
        </div>
      </main>
    </>
  );
}
