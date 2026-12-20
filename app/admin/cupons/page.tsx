'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { AdminPage, AdminPageHeader, AdminStats, MasterBadge, adminButton } from '@/components/admin/admin-page';
import { TbAlertCircle, TbCheck, TbCopy, TbPencil, TbInfoCircle, TbLoader2, TbPlus, TbTicket, TbTrash, TbX } from 'react-icons/tb';
import { Coupon, CouponPayload, createCoupon, deleteCoupon, getCoupons, updateCoupon } from '@/lib/api';
import { BrandLogo } from '@/components/brand/brand-logo';

const brl = (cents: number) => (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

function couponState(c: Coupon, now: number): { label: string; tone: string } {
  if (!c.is_active) return { label: 'Desativado', tone: 'bg-muted text-muted-foreground border-border' };
  if (c.expires_at && new Date(c.expires_at).getTime() <= now) return { label: 'Expirado', tone: 'bg-muted text-muted-foreground border-border' };
  if (c.starts_at && new Date(c.starts_at).getTime() > now) return { label: 'Agendado', tone: 'bg-sky-50 text-sky-700 border-sky-200' };
  if (c.max_uses && c.uses >= c.max_uses) return { label: 'Esgotado', tone: 'bg-amber-50 text-amber-700 border-amber-200' };
  return { label: 'Ativo', tone: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
}

function describeDiscount(c: Coupon) {
  if (c.discount_type === 'fixed') return `${brl(Math.round(c.discount_value * 100))} de desconto`;
  const cap = c.max_discount_cents ? ` (até ${brl(c.max_discount_cents)})` : '';
  return `${c.discount_value.toLocaleString('pt-BR')}% de desconto${cap}`;
}

export default function AdminCuponsPage() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Coupon | 'new' | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [now] = useState(() => Date.now());

  const showToast = (text: string) => {
    setToast(text);
    setTimeout(() => setToast(null), 3000);
  };

  const load = async () => {
    try {
      const res = await getCoupons();
      setCoupons(res.data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível carregar os cupons.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    getCoupons()
      .then((res) => active && setCoupons(res.data))
      .catch((err) => active && setError(err instanceof Error ? err.message : 'Não foi possível carregar os cupons.'))
      .finally(() => active && setIsLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(() => {
    const active = coupons.filter((c) => couponState(c, now).label === 'Ativo').length;
    const uses = coupons.reduce((sum, c) => sum + c.uses, 0);
    return { total: coupons.length, active, uses };
  }, [coupons, now]);

  const toggle = async (c: Coupon) => {
    try {
      await updateCoupon(c.coupon_id, { is_active: !c.is_active });
      await load();
      showToast(`Cupom ${c.code} ${c.is_active ? 'desativado' : 'ativado'}.`);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Não foi possível alterar o cupom.');
    }
  };

  const remove = async (c: Coupon) => {
    const question = c.uses > 0
      ? `O cupom ${c.code} já foi usado em pedidos, então será apenas desativado. Continuar?`
      : `Excluir o cupom ${c.code}? Esta ação não pode ser desfeita.`;
    if (!window.confirm(question)) return;
    try {
      const res = await deleteCoupon(c.coupon_id);
      await load();
      showToast(res.message);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Não foi possível excluir o cupom.');
    }
  };

  return (
    <div className="text-foreground">
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-2.5 rounded-lg bg-white border border-indigo-200 text-indigo-800 text-xs font-semibold shadow-xl flex items-center gap-2">
          <TbCheck className="w-4 h-4 text-emerald-600" />
          {toast}
        </div>
      )}

      <AdminPage>
        <AdminPageHeader
          title="Cupons de desconto"
          badge={<MasterBadge />}
          description="Crie códigos promocionais, defina regras de uso e acompanhe quantas vezes cada cupom foi aplicado."
          actions={
            <button type="button" onClick={() => setEditing('new')} className={adminButton.primary}>
              <TbPlus aria-hidden="true" className="size-3.5" />
              Novo cupom
            </button>
          }
        />
        <div className="rounded-xl p-4 border border-amber-200 bg-amber-50 text-amber-900 text-xs flex gap-3">
          <TbInfoCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            O desconto é aplicado sobre o valor dos produtos e <strong>sai do valor que o vendedor recebe</strong>. A taxa
            da plataforma não muda. Cada pedido aceita um cupom, e os produtos nunca ficam abaixo de R$ 1,00.
            Pedidos cancelados ou estornados liberam o uso do cupom.
          </p>
        </div>

        <AdminStats
          className="grid-cols-1"
          items={[
            { label: 'Cupons cadastrados', value: stats.total },
            { label: 'Ativos agora', value: stats.active, dot: 'bg-emerald-500' },
            { label: 'Usos em pedidos', value: stats.uses, dot: 'bg-sky-500' },
          ]}
        />

        {error && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
            <TbAlertCircle className="w-4 h-4" />
            {error}
          </div>
        )}

        {isLoading ? (
          <div className="bg-card rounded-xl p-12 border border-border flex flex-col items-center gap-3 text-muted-foreground">
            <BrandLogo size={56} />
            <span className="text-xs">Carregando cupons...</span>
          </div>
        ) : coupons.length === 0 ? (
          <div className="bg-card rounded-xl p-12 border border-border text-center space-y-3">
            <TbTicket className="w-10 h-10 text-indigo-600 mx-auto" />
            <p className="text-sm font-semibold">Nenhum cupom cadastrado</p>
            <button onClick={() => setEditing('new')} className="px-4 py-2 rounded-lg bg-primary text-white text-xs font-semibold cursor-pointer">
              Criar o primeiro cupom
            </button>
          </div>
        ) : (
          <div className="bg-card rounded-xl border border-border overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/50 text-muted-foreground border-b border-border font-semibold text-[11px]">
                <tr>
                  <th className="py-3 px-4">Código</th>
                  <th className="py-3 px-4">Desconto</th>
                  <th className="py-3 px-4">Regras</th>
                  <th className="py-3 px-4">Validade</th>
                  <th className="py-3 px-4 text-center">Usos</th>
                  <th className="py-3 px-4">Situação</th>
                  <th className="py-3 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {coupons.map((c) => {
                  const state = couponState(c, now);
                  return (
                    <tr key={c.coupon_id} className="hover:bg-muted/70">
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => {
                            void navigator.clipboard?.writeText(c.code);
                            showToast(`Código ${c.code} copiado.`);
                          }}
                          className="whitespace-nowrap font-mono font-semibold text-foreground flex items-center gap-1.5 cursor-pointer hover:text-indigo-600"
                          title="Copiar código"
                        >
                          {c.code}
                          <TbCopy className="w-3 h-3 text-muted-foreground" />
                        </button>
                        {c.description && <span className="block text-[11px] text-muted-foreground max-w-[220px] truncate">{c.description}</span>}
                      </td>
                      <td className="py-3 px-4 font-semibold text-foreground">{describeDiscount(c)}</td>
                      <td className="py-3 px-4 text-[11px] text-muted-foreground space-y-0.5">
                        <span className="block">{c.min_order_cents ? `Mínimo ${brl(c.min_order_cents)}` : 'Sem valor mínimo'}</span>
                        <span className="block">{c.max_uses_per_user}x por cliente</span>
                      </td>
                      <td className="py-3 px-4 text-[11px] text-muted-foreground">
                        {c.starts_at && <span className="block">De {new Date(c.starts_at).toLocaleDateString('pt-BR')}</span>}
                        <span className="block">
                          {c.expires_at ? `Até ${new Date(c.expires_at).toLocaleDateString('pt-BR')}` : 'Sem prazo'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center font-semibold text-foreground">
                        {c.uses}
                        {c.max_uses ? <span className="text-muted-foreground font-normal">/{c.max_uses}</span> : null}
                      </td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => toggle(c)}
                          className={`px-2.5 py-1 rounded-full text-[10px] font-semibold border cursor-pointer ${state.tone}`}
                          title={c.is_active ? 'Clique para desativar' : 'Clique para ativar'}
                        >
                          {state.label}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex gap-1">
                          <button onClick={() => setEditing(c)} className="p-1.5 rounded-lg text-indigo-600 hover:bg-indigo-50 cursor-pointer" title="Editar">
                            <TbPencil className="w-4 h-4" />
                          </button>
                          <button onClick={() => remove(c)} className="p-1.5 rounded-lg text-muted-foreground hover:text-red-600 hover:bg-red-50 cursor-pointer" title="Excluir">
                            <TbTrash className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </AdminPage>

      {editing && (
        <CouponFormModal
          coupon={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)}
          onSaved={async (message) => {
            setEditing(null);
            await load();
            showToast(message);
          }}
        />
      )}
    </div>
  );
}

/** Converte "2026-12-31" (input date) para ISO no fim/início do dia local. */
function toIso(date: string, endOfDay: boolean) {
  if (!date) return null;
  const d = new Date(`${date}T${endOfDay ? '23:59:59' : '00:00:00'}`);
  return d.toISOString();
}
function toDateInput(iso: string | null) {
  if (!iso) return '';
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
const toCents = (value: string) => (value.trim() ? Math.round(Number(value.replace(',', '.')) * 100) : null);
const fromCents = (cents: number | null) => (cents ? (cents / 100).toFixed(2).replace('.', ',') : '');

function CouponFormModal({
  coupon,
  onClose,
  onSaved,
}: {
  coupon?: Coupon;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const used = (coupon?.uses ?? 0) > 0;
  const [code, setCode] = useState(coupon?.code ?? '');
  const [description, setDescription] = useState(coupon?.description ?? '');
  const [type, setType] = useState<'percent' | 'fixed'>(coupon?.discount_type ?? 'percent');
  const [value, setValue] = useState(coupon ? String(coupon.discount_value).replace('.', ',') : '10');
  const [maxDiscount, setMaxDiscount] = useState(fromCents(coupon?.max_discount_cents ?? null));
  const [minOrder, setMinOrder] = useState(fromCents(coupon?.min_order_cents ?? null));
  const [maxUses, setMaxUses] = useState(coupon?.max_uses ? String(coupon.max_uses) : '');
  const [perUser, setPerUser] = useState(String(coupon?.max_uses_per_user ?? 1));
  const [startsAt, setStartsAt] = useState(toDateInput(coupon?.starts_at ?? null));
  const [expiresAt, setExpiresAt] = useState(toDateInput(coupon?.expires_at ?? null));
  const [isActive, setIsActive] = useState(coupon?.is_active ?? true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericValue = Number(value.replace(',', '.'));
    if (!Number.isFinite(numericValue) || numericValue <= 0) {
      setError('Informe um valor de desconto válido.');
      return;
    }
    const payload: CouponPayload = {
      code: code.trim().toUpperCase(),
      description: description.trim() || null,
      discount_type: type,
      discount_value: numericValue,
      max_discount_cents: type === 'percent' ? toCents(maxDiscount) : null,
      min_order_cents: toCents(minOrder) ?? 0,
      max_uses: maxUses.trim() ? Number(maxUses) : null,
      max_uses_per_user: Number(perUser) || 1,
      starts_at: toIso(startsAt, false),
      expires_at: toIso(expiresAt, true),
      is_active: isActive,
    };
    if (used && coupon) {
      // Cupom já usado: código e tipo ficam travados no servidor.
      delete payload.code;
      delete payload.discount_type;
    }
    setSaving(true);
    setError(null);
    try {
      const res = coupon ? await updateCoupon(coupon.coupon_id, payload) : await createCoupon(payload);
      onSaved(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível salvar o cupom.');
    } finally {
      setSaving(false);
    }
  };

  const input =
    'w-full bg-muted/50 border border-border rounded-lg px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-ring focus:bg-card disabled:opacity-60';
  const label = 'text-xs font-semibold text-foreground block mb-1';

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-xl border border-border max-w-lg w-full p-6 space-y-4 relative shadow-2xl">
        <button onClick={onClose} className="absolute right-4 top-4 p-1.5 rounded-lg text-muted-foreground hover:bg-muted cursor-pointer" title="Fechar">
          <TbX className="w-5 h-5" />
        </button>
        <h3 className="text-xl font-semibold text-foreground">{coupon ? `Editar ${coupon.code}` : 'Novo cupom'}</h3>
        {used && (
          <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
            Este cupom já foi usado: o código e o tipo de desconto não podem mudar.
          </p>
        )}
        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
            <TbAlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        <form onSubmit={submit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={label}>Código *</label>
              <input
                required
                value={code}
                disabled={used}
                maxLength={40}
                onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))}
                placeholder="NATAL10"
                className={`${input} font-mono font-semibold`}
              />
            </div>
            <div>
              <label className={label}>Tipo de desconto</label>
              <select value={type} disabled={used} onChange={(e) => setType(e.target.value as 'percent' | 'fixed')} className={input}>
                <option value="percent">Percentual (%)</option>
                <option value="fixed">Valor fixo (R$)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={label}>{type === 'percent' ? 'Percentual (1 a 90) *' : 'Valor do desconto (R$) *'}</label>
              <input required inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} className={input} />
            </div>
            {type === 'percent' && (
              <div>
                <label className={label}>Desconto máximo (R$)</label>
                <input inputMode="decimal" value={maxDiscount} onChange={(e) => setMaxDiscount(e.target.value)} placeholder="Sem limite" className={input} />
              </div>
            )}
          </div>

          <div>
            <label className={label}>Descrição (só para você)</label>
            <input value={description} maxLength={255} onChange={(e) => setDescription(e.target.value)} placeholder="Campanha de Natal" className={input} />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className={label}>Compra mínima (R$)</label>
              <input inputMode="decimal" value={minOrder} onChange={(e) => setMinOrder(e.target.value)} placeholder="0,00" className={input} />
            </div>
            <div>
              <label className={label}>Usos no total</label>
              <input type="number" min={1} value={maxUses} onChange={(e) => setMaxUses(e.target.value)} placeholder="Ilimitado" className={input} />
            </div>
            <div>
              <label className={label}>Usos por cliente</label>
              <input type="number" min={1} max={1000} required value={perUser} onChange={(e) => setPerUser(e.target.value)} className={input} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={label}>Vale a partir de</label>
              <input type="date" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} className={input} />
            </div>
            <div>
              <label className={label}>Vale até</label>
              <input type="date" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} className={input} />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-foreground cursor-pointer">
            <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="accent-indigo-600" />
            Cupom ativo
          </label>

          <div className="pt-2 flex justify-end gap-2">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg text-xs font-medium text-muted-foreground hover:bg-muted cursor-pointer">
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-lg bg-primary hover:bg-indigo-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {saving ? <TbLoader2 className="w-3.5 h-3.5 animate-spin" /> : <TbCheck className="w-3.5 h-3.5" />}
              Salvar cupom
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
