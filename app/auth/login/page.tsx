'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Sparkles,
  Gamepad2,
  ShieldCheck,
  ShoppingBag,
} from 'lucide-react';
import { useAuth } from '@/context/auth-context';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const registeredSuccess = searchParams.get('registered') === 'true';

  const { login } = useAuth();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(
    registeredSuccess ? 'Conta criada com sucesso! Faça login para continuar.' : null
  );


  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const cleanIdentifier = identifier.trim();
    if (!cleanIdentifier) {
      setErrorMessage('Por favor, informe seu e-mail ou nome de usuário.');
      return;
    }

    if (!password) {
      setErrorMessage('Por favor, informe sua senha.');
      return;
    }

    setIsLoading(true);

    try {
      const isEmail = cleanIdentifier.includes('@');
      const payload = isEmail
        ? { email: cleanIdentifier, password }
        : { username: cleanIdentifier, password };

      const user = await login(payload);

      setSuccessMessage(`Bem-vindo de volta, ${user.username}! Redirecionando...`);


      setTimeout(() => {
        if (user.role === 'admin') {
          router.push('/admin/dashboard');
        } else {
          // Papel 'buyer' (ou qualquer cliente da loja) vai para a tela home do cliente
          router.push('/client/home');
        }
      }, 700);
    } catch (err: unknown) {
      const error = err as { message?: string };
      setErrorMessage(
        error.message || 'Falha ao autenticar. Verifique suas credenciais e tente novamente.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="min-h-screen w-full flex bg-[url('/login-img.jpg')] text-zinc-100  relative overflow-hidden">


      <div className="flex-1 flex flex-col justify-center items-center px-6 py-12 lg:px-12 z-10 bg-black">
        <div className="w-full max-w-md">
          {/* Logo e cabeçalho */}
          <div className="mb-8">
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-zinc-900/80 border border-zinc-800 text-xs font-medium text-zinc-300 hover:border-zinc-700 transition-colors mb-6"
            >
              <Gamepad2 className="w-4 h-4 text-indigo-400" />
              <span>UGC Marketplace</span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            </Link>

            <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Acesse sua Conta
            </h1>
            <p className="mt-2 text-sm text-zinc-400">
              Entre para comprar, publicar e gerenciar seus itens 3D exclusivos no marketplace.
            </p>
          </div>

          {/* Card do Formulário */}
          <div className="glass-card rounded-2xl p-7 sm:p-8 backdrop-blur-xl">
            {/* Alerta de Erro */}
            {errorMessage && (
              <div className="mb-6 p-4 rounded-xl bg-red-950/40 border border-red-800/60 text-red-300 text-sm flex items-start gap-3 animate-in fade-in duration-200">
                <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                <div className="flex-1 leading-relaxed">{errorMessage}</div>
              </div>
            )}

            {/* Alerta de Sucesso */}
            {successMessage && (
              <div className="mb-6 p-4 rounded-xl bg-emerald-950/40 border border-emerald-800/60 text-emerald-300 text-sm flex items-start gap-3 animate-in fade-in duration-200">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div className="flex-1 leading-relaxed">{successMessage}</div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Identificador (E-mail ou Username) */}
              <div>
                <label
                  htmlFor="identifier"
                  className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-2"
                >
                  E-mail ou Nome de Usuário
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    id="identifier"
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="seu_usuario ou nome@email.com"
                    autoComplete="username"
                    disabled={isLoading}
                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-zinc-900/90 border border-zinc-800 text-zinc-100 placeholder-zinc-500 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all disabled:opacity-60"
                  />
                </div>
              </div>

              {/* Senha */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label
                    htmlFor="password"
                    className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider"
                  >
                    Senha
                  </label>
                  <a
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      alert('Para redefinir sua senha, entre em contato com o suporte ou administrador.');
                    }}
                    className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors"
                  >
                    Esqueceu a senha?
                  </a>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    autoComplete="current-password"
                    disabled={isLoading}
                    className="w-full pl-10 pr-11 py-3 rounded-xl bg-zinc-900/90 border border-zinc-800 text-zinc-100 placeholder-zinc-500 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all disabled:opacity-60"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    tabIndex={-1}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-zinc-500 hover:text-zinc-300 transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Lembrar-me */}
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded border-zinc-700 bg-zinc-800 text-indigo-600 focus:ring-indigo-500 focus:ring-offset-zinc-900"
                  />
                  <span className="text-xs text-zinc-400">Permanecer conectado</span>
                </label>
              </div>

              {/* Botão de Entrar */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full mt-2 py-3.5 px-4 rounded-xl bg-gradient-to-r from-indigo-500 via-indigo-600 to-violet-600 hover:from-indigo-600 hover:to-violet-700 text-white text-sm font-semibold shadow-lg shadow-indigo-600/25 active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Autenticando...</span>
                  </>
                ) : (
                  <>
                    <span>Entrar na Plataforma</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            {/* Separador */}
            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-zinc-800" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-[#121217] px-3 text-zinc-500 font-medium">Novo por aqui?</span>
              </div>
            </div>

            {/* Botão Cadastre-se */}
            <Link
              href="/auth/register"
              className="w-full py-3 px-4 rounded-xl border border-zinc-800 bg-zinc-900/60 hover:bg-zinc-800/80 hover:border-zinc-700 text-zinc-200 text-sm font-medium transition-all flex items-center justify-center gap-2 text-center"
            >
              <span>Criar uma nova conta grátis</span>
              <Sparkles className="w-4 h-4 text-violet-400" />
            </Link>
          </div>

          {/* Rodapé / Status */}
          <div className="mt-8 text-center text-xs text-zinc-500">
            Conectado com segurança ao Backend API Fastify • Proteção JWT 256-bit
          </div>
        </div>
      </div>

      {/* Lado Direito - Showcase Visual do Marketplace (Desktop) */}
      <div className="hidden lg:flex flex-1 relative flex-col justify-between p-12 border-l border-zinc-800/60 overflow-hidden">
        {/* Glow central */}
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 via-violet-500/5 to-transparent pointer-events-none" />

        {/* Topo do Showcase */}
        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center text-white shadow-md shadow-indigo-500/30">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-white tracking-wide">UGC CREATORS HUB</p>
              <p className="text-xs text-zinc-400">Roblox 3D Asset Ecosystem</p>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/10 border border-indigo-500/20 text-indigo-300">
            v1.0 API Ready
          </span>
        </div>

        {/* 
        <div className="relative z-10 max-w-lg my-auto space-y-6">
          <img src="/login-img.jpg" alt="" />
        </div>
 */}


        {/* Rodapé do showcase */}
        <div className="relative z-10 pt-6 border-t border-zinc-800/60 flex items-center justify-between text-xs text-zinc-500">
          <span>© 2026 UGC Marketplace. Todos os direitos reservados.</span>
          <span>Desenvolvido para criadores</span>
        </div>
      </div>


    </main >
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen w-full flex items-center justify-center bg-[#09090b] text-zinc-400">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}

