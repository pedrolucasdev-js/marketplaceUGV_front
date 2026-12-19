'use client';

import { useEffect, useRef, useState } from 'react';
import { loadConnectAndInitialize } from '@stripe/connect-js/pure';
import { createStripeConnectAccountSession } from '@/lib/api';

interface StripeAccountFormProps {
  mode: 'account-onboarding' | 'account-management';
  onExit: () => void;
}

export function StripeAccountForm({ mode, onExit }: StripeAccountFormProps) {
  const container = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const host = container.current;
    if (!host) return;
    let active = true;
    let element: HTMLElement | undefined;

    async function mount() {
      const session = await createStripeConnectAccountSession();
      if (!active) return;
      let firstSecret: string | undefined = session.clientSecret;
      const connect = loadConnectAndInitialize({
        publishableKey: session.publishableKey,
        locale: 'pt-BR',
        fetchClientSecret: async () => {
          if (firstSecret) {
            const secret = firstSecret;
            firstSecret = undefined;
            return secret;
          }
          return (await createStripeConnectAccountSession()).clientSecret;
        },
      });
      const onboarding = mode === 'account-onboarding' ? connect.create('account-onboarding') : null;
      onboarding?.setOnExit(onExit);
      const component = onboarding ?? connect.create('account-management');
      component.setOnLoaderStart(() => { if (active) setLoading(false); });
      component.setOnLoadError(() => {
        if (active) {
          setLoading(false);
          setError('Não foi possível carregar o formulário da Stripe.');
        }
      });
      element = component;
      host?.appendChild(component);
    }

    void mount().catch((cause: unknown) => {
      if (active) {
        setLoading(false);
        setError(cause instanceof Error ? cause.message : 'Falha ao iniciar o cadastro.');
      }
    });

    return () => {
      active = false;
      element?.remove();
    };
  }, [mode, onExit]);

  return (
    <div className="min-w-0 rounded-xl bg-white p-2 text-slate-900">
      {loading && <p role="status" className="p-2 text-sm">Carregando formulário da Stripe…</p>}
      {error && <p role="alert" className="p-2 text-sm text-red-700">{error}</p>}
      <div ref={container} />
    </div>
  );
}
