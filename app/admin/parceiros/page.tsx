'use client';

import Link from 'next/link';
import { TbExternalLink, TbLock } from 'react-icons/tb';
import { PartnerRequestsManager } from '@/components/admin/partners/partner-requests-manager';
import { useAuth } from '@/context/auth-context';

export default function ParceirosPage() {
  const { user } = useAuth();
  const canView = user?.role === 'admin' || (user?.role === 'creator' && user.masterrole);

  return (
    <main className="mx-auto w-full max-w-7xl space-y-5 px-4 py-6 sm:px-6 sm:py-8">
      <header className="flex flex-wrap items-end justify-between gap-3 border-b border-border pb-5">
        <div>
          <p className="text-xs text-muted-foreground">Administração</p>
          <h1 className="mt-0.5 text-2xl font-semibold tracking-tight text-foreground">Parceiros</h1>
          <p className="mt-1 max-w-xl text-sm text-muted-foreground">
            Acompanhe as propostas recebidas, registre o andamento de cada contato e mantenha a fila organizada.
          </p>
        </div>
        <Link
          href="/parcerias"
          target="_blank"
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-[13px] font-medium text-foreground shadow-xs transition-colors hover:bg-muted"
        >
          <TbExternalLink aria-hidden="true" className="size-3.5" />
          Ver formulário público
        </Link>
      </header>

      {canView ? (
        <PartnerRequestsManager key={user.user_id} />
      ) : (
        <section className="rounded-xl border border-border bg-card p-6 text-card-foreground">
          <TbLock aria-hidden="true" className="mb-3 size-5 text-muted-foreground" />
          <h2 className="font-semibold">Acesso restrito</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            As propostas estão disponíveis para administradores e criadores com acesso Master.
          </p>
        </section>
      )}
    </main>
  );
}
