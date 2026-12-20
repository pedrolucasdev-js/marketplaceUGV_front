'use client';

import React, { useEffect, useRef, useState, Suspense } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { TbAlertCircle, TbArrowLeft, TbArrowRight, TbCircleCheck, TbEye, TbEyeOff, TbHelpCircle, TbLoader2, TbLock, TbShieldCheck, TbTrophy, TbUser, TbWallet, TbX, TbBolt } from 'react-icons/tb';
import { useAuth } from '@/context/auth-context';
import { getLoginDestination } from '@/lib/private-routes';
import { BrandLogo } from '@/components/brand/brand-logo';

const highlights = [
  { icon: TbBolt, title: 'Venda em minutos', text: 'Publique modelos 3D e itens digitais com entrega automática.' },
  { icon: TbWallet, title: 'Saque via Pix', text: 'Acompanhe seu saldo e saque direto pela plataforma.' },
  { icon: TbTrophy, title: 'Premiações por marcos', text: 'Placas oficiais para quem chega a 100 mil e 1 milhão de vendas.' },
];

const inputClass =
  'peer h-12 w-full rounded-xl border border-white/10 bg-white/5 pl-11 pr-4 text-sm text-white placeholder-zinc-500 outline-none transition focus:border-violet-400 focus:bg-white/[0.07] focus:ring-4 focus:ring-violet-500/20 disabled:opacity-60 aria-[invalid=true]:border-rose-400/70';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, user: loggedUser, isAuthenticated } = useAuth();
  const registeredSuccess = searchParams.get('registered') === 'true';
  const requestedRedirect = searchParams.get('redirect');
  const expired = searchParams.get('expired') === '1';

  const [isLoading, setIsLoading] = useState(false);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [invalidField, setInvalidField] = useState<'identifier' | 'password' | null>(null);
  const [showHelp, setShowHelp] = useState(false);
  const identifierRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const [errorMessage, setErrorMessage] = useState<string | null>(
    expired ? 'Sua sessão expirou. Entre novamente para continuar.' : null,
  );
  const [successMessage, setSuccessMessage] = useState<string | null>(
    registeredSuccess ? 'Conta criada com sucesso! Entre para começar.' : null,
  );

  useEffect(() => {
    if (!isLoading && isAuthenticated && loggedUser) {
      router.replace(getLoginDestination(loggedUser, requestedRedirect));
    }
  }, [isAuthenticated, loggedUser, isLoading, requestedRedirect, router]);

  useEffect(() => {
    if (!showHelp) return;
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setShowHelp(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showHelp]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    setInvalidField(null);

    const cleanIdentifier = identifier.trim();
    if (!cleanIdentifier) {
      setErrorMessage('Informe seu usuário ou e-mail.');
      setInvalidField('identifier');
      identifierRef.current?.focus();
      return;
    }
    if (!password) {
      setErrorMessage('Informe sua senha.');
      setInvalidField('password');
      passwordRef.current?.focus();
      return;
    }

    setIsLoading(true);
    try {
      const payload = cleanIdentifier.includes('@')
        ? { email: cleanIdentifier, password }
        : { username: cleanIdentifier, password };
      const authenticatedUser = await login(payload);
      window.location.replace(getLoginDestination(authenticatedUser, requestedRedirect));
    } catch (err: unknown) {
      const error = err as { message?: string };
      setErrorMessage(error.message || 'Usuário ou senha incorretos. Tente novamente.');
      setPassword('');
      passwordRef.current?.focus();
      setIsLoading(false);
    }
  };

  const trackCapsLock = (event: React.KeyboardEvent<HTMLInputElement>) => {
    setCapsLock(event.getModifierState?.('CapsLock') ?? false);
  };

  return (
    <main className="relative grid min-h-screen w-full bg-zinc-950 font-sans text-white lg:grid-cols-[1.1fr_1fr]">
      {/* Painel da marca (desktop) */}
      <section aria-hidden="true" className="relative hidden overflow-hidden lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="absolute inset-0 bg-cover bg-center opacity-50" style={{ backgroundImage: 'url("/background_login.jpg")' }} />
        <div className="absolute inset-0 bg-gradient-to-br from-violet-950/90 via-zinc-950/70 to-indigo-950/90" />
        <div className="absolute -left-24 top-1/3 size-96 rounded-full bg-violet-600/30 blur-3xl" />
        <div className="absolute -bottom-24 right-0 size-80 rounded-full bg-fuchsia-500/20 blur-3xl" />

        <Image src="/logo-marca.png" alt="" width={140} height={140} className="relative h-auto w-32 object-contain" priority />

        <div className="relative max-w-lg">
          <p className="text-sm font-semibold uppercase tracking-widest text-violet-300">Plataforma para criadores</p>
          <h2 className="mt-3 text-balance text-4xl font-bold leading-tight tracking-tight xl:text-5xl">
            Transforme suas criações em <span className="bg-gradient-to-r from-amber-200 to-orange-400 bg-clip-text text-transparent">vendas reais</span>.
          </h2>
          <ul className="mt-10 space-y-5">
            {highlights.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-4">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/10 backdrop-blur">
                  <Icon className="size-5 text-amber-300" />
                </span>
                <span>
                  <span className="block font-semibold">{title}</span>
                  <span className="mt-0.5 block text-sm text-zinc-300">{text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative flex items-center gap-2 text-xs text-zinc-400">
          Pagamentos processados pelo Asaas e dados bancários criptografados.
        </p>
      </section>

      {/* Formulário */}
      <section className="relative flex min-h-screen flex-col items-center justify-center px-4 py-10 sm:px-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-25 lg:hidden"
          style={{ backgroundImage: 'url("/background_login.jpg")' }}
        />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-b from-zinc-950/40 via-zinc-950/80 to-zinc-950 lg:hidden" />

        <div className="relative w-full max-w-[420px]">
          <Link
            href="/"
            className="mb-8 inline-flex items-center gap-2 rounded-full px-1 py-1 text-sm font-medium text-zinc-400 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-violet-400"
          >
            <TbArrowLeft aria-hidden="true" className="size-4" />
            Voltar para o início
          </Link>

          <div className="rounded-3xl border border-white/10 bg-zinc-900/80 p-7 shadow-2xl shadow-black/60 backdrop-blur-xl sm:p-9">
            <Image src="/logo-marca.png" alt="UGC Creator Devs" width={96} height={96} className="mx-auto mb-5 h-auto w-20 object-contain lg:hidden" />
            <h1 className="text-2xl font-bold tracking-tight">Bem-vindo de volta</h1>
            <p className="mt-1.5 text-sm text-zinc-400">Entre para acessar sua loja, seus pedidos e seus ganhos.</p>

            <div aria-live="polite" className="mt-6 empty:hidden">
              {errorMessage && (
                <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-200">
                  <TbAlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-rose-400" />
                  <span>{errorMessage}</span>
                </div>
              )}
              {successMessage && (
                <div className="flex items-start gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-200">
                  <TbCircleCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-emerald-400" />
                  <span>{successMessage}</span>
                </div>
              )}
            </div>

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
              <div>
                <label htmlFor="identifier" className="mb-1.5 block text-sm font-medium text-zinc-200">Usuário ou e-mail</label>
                <div className="relative">
                  <input
                    ref={identifierRef}
                    type="text"
                    id="identifier"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="seu_usuario ou voce@email.com"
                    autoComplete="username"
                    autoCapitalize="none"
                    spellCheck={false}
                    autoFocus
                    disabled={isLoading}
                    aria-invalid={invalidField === 'identifier'}
                    className={inputClass}
                  />
                  <TbUser aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-zinc-500 peer-focus:text-violet-300" />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label htmlFor="password" className="block text-sm font-medium text-zinc-200">Senha</label>
                  <button
                    type="button"
                    onClick={() => setShowHelp(true)}
                    className="text-xs font-medium text-violet-300 hover:text-violet-200 hover:underline"
                  >
                    Esqueceu a senha?
                  </button>
                </div>
                <div className="relative">
                  <input
                    ref={passwordRef}
                    type={showPassword ? 'text' : 'password'}
                    id="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onKeyUp={trackCapsLock}
                    onKeyDown={trackCapsLock}
                    onBlur={() => setCapsLock(false)}
                    placeholder="Sua senha"
                    autoComplete="current-password"
                    disabled={isLoading}
                    aria-invalid={invalidField === 'password'}
                    aria-describedby={capsLock ? 'caps-lock-warning' : undefined}
                    className={`${inputClass} pr-12`}
                  />
                  <TbLock aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-zinc-500 peer-focus:text-violet-300" />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                    aria-pressed={showPassword}
                    className="absolute inset-y-1 right-1 grid w-10 place-items-center rounded-lg text-zinc-400 transition-colors hover:bg-white/5 hover:text-white focus-visible:outline-2 focus-visible:outline-violet-400"
                  >
                    {showPassword ? <TbEyeOff className="size-4" /> : <TbEye className="size-4" />}
                  </button>
                </div>
                {capsLock && (
                  <p id="caps-lock-warning" className="mt-1.5 text-xs font-medium text-amber-300">Caps Lock está ativado.</p>
                )}
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="group relative mt-2 flex h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 text-sm font-semibold text-white shadow-lg shadow-violet-900/40 transition hover:from-violet-500 hover:to-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-400 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isLoading ? (
                  <>
                    <TbLoader2 aria-hidden="true" className="size-4 animate-spin" />
                    Entrando…
                  </>
                ) : (
                  <>
                    Entrar
                    <TbArrowRight aria-hidden="true" className="size-4 transition-transform group-hover:translate-x-0.5" />
                  </>
                )}
              </button>
            </form>

            <div className="my-6 flex items-center gap-3 text-xs text-zinc-500">
              <span className="h-px flex-1 bg-white/10" />
              Novo por aqui?
              <span className="h-px flex-1 bg-white/10" />
            </div>

            <Link
              href="/auth/register"
              className="flex h-12 w-full items-center justify-center rounded-xl border border-white/15 text-sm font-semibold text-white transition hover:border-white/30 hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-violet-400"
            >
              Criar conta grátis
            </Link>
          </div>
        </div>
      </section>

      {showHelp && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={(event) => event.target === event.currentTarget && setShowHelp(false)}
        >
          <div role="dialog" aria-modal="true" aria-labelledby="help-title" className="w-full max-w-sm rounded-2xl border border-white/10 bg-zinc-900 p-6 text-white shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <span className="grid size-9 place-items-center rounded-xl bg-violet-500/15 text-violet-300">
                  <TbHelpCircle aria-hidden="true" className="size-5" />
                </span>
                <h2 id="help-title" className="font-semibold">Recuperar acesso</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowHelp(false)}
                aria-label="Fechar"
                autoFocus
                className="rounded-lg p-1 text-zinc-400 hover:bg-white/5 hover:text-white"
              >
                <TbX className="size-4" />
              </button>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-zinc-300">
              Você pode entrar com o <strong className="text-white">nome de usuário</strong> ou com o <strong className="text-white">e-mail</strong> cadastrado.
              Se não lembrar a senha, fale com o suporte da plataforma informando o e-mail da sua conta. Por segurança, nunca envie sua senha.
            </p>
            <div className="mt-6 flex gap-2">
              <Link href="/faq" className="flex-1 rounded-xl bg-white py-2.5 text-center text-sm font-semibold text-zinc-950 hover:bg-zinc-200">
                Ajuda e suporte
              </Link>
              <button type="button" onClick={() => setShowHelp(false)} className="flex-1 rounded-xl border border-white/15 py-2.5 text-sm font-semibold hover:bg-white/5">
                Voltar
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen w-full items-center justify-center bg-zinc-950 text-white">
          <BrandLogo size={72} tone="dark" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
