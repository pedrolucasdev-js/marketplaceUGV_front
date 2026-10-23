'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Eye,
  EyeOff,
  Loader2,
  AlertCircle,
  CheckCircle2,
  X,
  Mail,
  Zap,
  HelpCircle,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '@/context/auth-context';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const registeredSuccess = searchParams.get('registered') === 'true';
  const redirectParam = searchParams.get('redirect');

  const { login, user: loggedUser, isAuthenticated } = useAuth();

  // Se já estiver logado, redireciona para a área correspondente
  React.useEffect(() => {
    if (isAuthenticated && loggedUser) {
      if (loggedUser.role === 'admin' || loggedUser.role === 'creator') {
        router.replace('/admin/dashboard');
      } else {
        router.replace('/client/home');
      }
    }
  }, [isAuthenticated, loggedUser, router]);

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(
    registeredSuccess ? 'Conta criada com sucesso! Faça login para continuar.' : null
  );

  // Modais auxiliares inspirados no fluxo oficial
  const [showForgotPasswordModal, setShowForgotPasswordModal] = useState(false);
  const [showQuickLoginModal, setShowQuickLoginModal] = useState(false);
  const [showEmailCodeModal, setShowEmailCodeModal] = useState(false);
  const [codeEmailInput, setCodeEmailInput] = useState('');
  const [codeSentSuccess, setCodeSentSuccess] = useState(false);

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const cleanIdentifier = identifier.trim();
    if (!cleanIdentifier) {
      setErrorMessage('Por favor, informe seu usuário ou e-mail.');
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

      const authenticatedUser = await login(payload);
      const userRole = authenticatedUser.role;

      if (userRole === 'admin' || userRole === 'creator') {
        setSuccessMessage('Acesso Autorizado! Entrando no Painel do Criador...');
        setTimeout(() => {
          router.push(redirectParam || '/admin/dashboard');
        }, 800);
      } else {
        setSuccessMessage(`Bem-vindo(a), ${authenticatedUser.username}! Entrando no Marketplace...`);
        setTimeout(() => {
          router.push(redirectParam || '/client/home');
        }, 800);
      }
    } catch (err: unknown) {
      const error = err as { message?: string };
      setErrorMessage(
        error.message || 'Nome de usuário ou senha incorretos. Tente novamente.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  // Preenchimento com 1 clique pela "Entrada Rápida"
  const handleQuickAccountSelect = (userType: 'buyer' | 'creator') => {
    if (userType === 'buyer') {
      setIdentifier('pedroldima52@gmail.com');
      setPassword('123456');
    } else {
      setIdentifier('douglas009nunes@gmail.com');
      setPassword('123456');
    }
    setShowQuickLoginModal(false);
  };

  return (
    <main className="min-h-screen w-full relative flex flex-col items-center justify-between p-4 sm:p-6 bg-black overflow-x-hidden select-none font-sans">
      {/* Background estilizado com mosaico de experiências Roblox em ângulo */}
      <div
        className="absolute inset-0 bg-cover bg-center opacity-65 scale-105 pointer-events-none transition-transform duration-1000"
        style={{
          backgroundImage: "url('/roblox_login_backdrop.jpg')",
        }}
      />

      {/* Vinheta escura profunda e gradiente radial para destacar o modal central */}
      <div className="absolute inset-0 bg-radial from-transparent via-black/55 to-black/90 pointer-events-none" />
      <div className="absolute inset-0 bg-black/45 backdrop-blur-[1px] pointer-events-none" />

      {/* Espaçador superior invisível para balancear o layout */}
      <div className="w-full h-4 sm:h-8" />

      {/* Card Central Oficial Estilo Roblox */}
      <div className="relative z-10 w-full max-w-[420px] bg-[#232527] border border-[#393b3d]/90 rounded-2xl p-7 sm:p-9 shadow-2xl shadow-black/90 my-auto">
        {/* Título Oficial */}
        <h1 className="text-2xl sm:text-[26px] font-bold text-white text-center tracking-tight mb-6">
          Entrar na Roblox
        </h1>

        {/* Mensagens de Feedback */}
        {errorMessage && (
          <div className="mb-4 p-3 rounded-lg bg-[#3d181a] border border-[#7a2228] text-[#ff8080] text-xs flex items-center gap-2 animate-in fade-in duration-150">
            <AlertCircle className="w-4 h-4 shrink-0 text-[#ff4d4d]" />
            <span className="flex-1 font-medium">{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div className="mb-4 p-3 rounded-lg bg-[#14301d] border border-[#235e35] text-[#7ee79d] text-xs flex items-center gap-2 animate-in fade-in duration-150">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-[#4ade80]" />
            <span className="flex-1 font-medium">{successMessage}</span>
          </div>
        )}

        {/* Formulário */}
        <form onSubmit={handleSubmit} className="space-y-3">
          {/* Campo: Usuário / E-mail / Telefone */}
          <div>
            <input
              type="text"
              id="identifier"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="Usuário/e-mail/telefone"
              autoComplete="username"
              disabled={isLoading}
              className="w-full h-11 px-3.5 rounded-lg bg-[#393b3d] text-white placeholder-[#8c9298] text-sm border border-transparent focus:border-zinc-400 focus:outline-none transition-colors"
            />
          </div>

          {/* Campo: Senha */}
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Senha"
              autoComplete="current-password"
              disabled={isLoading}
              className="w-full h-11 px-3.5 pr-10 rounded-lg bg-[#393b3d] text-white placeholder-[#8c9298] text-sm border border-transparent focus:border-zinc-400 focus:outline-none transition-colors"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              tabIndex={-1}
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-zinc-400 hover:text-white transition-colors cursor-pointer"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          {/* Botão Oficial: Entrar (fundo escuro com contorno prateado/branco suave) */}
          <div className="pt-1">
            <button
              type="submit"
              disabled={isLoading}
              className="w-full h-11 rounded-lg bg-[#393b3d] hover:bg-[#484a4e] border border-zinc-400/80 hover:border-white text-white font-semibold text-sm transition-all cursor-pointer flex items-center justify-center gap-2 active:scale-[0.99] disabled:opacity-60"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                  <span>Entrando...</span>
                </>
              ) : (
                <span>Entrar</span>
              )}
            </button>
          </div>
        </form>

        {/* Link: Esqueceu a senha ou nome de usuário? */}
        <button
          type="button"
          onClick={() => setShowForgotPasswordModal(true)}
          className="w-full text-center text-xs text-[#b8b8b8] hover:text-white hover:underline transition-colors mt-3.5 mb-5 cursor-pointer block"
        >
          Esqueceu a senha ou nome de usuário?
        </button>

        {/* Botão Secundário: Envie-me um código único por e-mail */}
        <button
          type="button"
          onClick={() => setShowEmailCodeModal(true)}
          className="w-full h-10 rounded-lg bg-[#393b3d] hover:bg-[#484a4e] text-white text-xs font-semibold transition-colors cursor-pointer flex items-center justify-center gap-2 mb-2.5 active:scale-[0.99]"
        >
          <span>Envie-me um código único por e-mail</span>
        </button>

        {/* Botão Secundário: Entrada rápida */}
        <button
          type="button"
          onClick={() => setShowQuickLoginModal(true)}
          className="w-full h-10 rounded-lg bg-[#393b3d] hover:bg-[#484a4e] text-white text-xs font-semibold transition-colors cursor-pointer flex items-center justify-center gap-2 active:scale-[0.99]"
        >
          <Zap className="w-3.5 h-3.5 text-amber-400" />
          <span>Entrada rápida</span>
        </button>

        {/* Link de Cadastro */}
        <div className="text-center text-xs text-[#b8b8b8] mt-6 pt-1">
          Não possui uma conta?{' '}
          <Link
            href="/auth/register"
            className="text-white font-semibold hover:underline transition-colors"
          >
            Cadastrar-se
          </Link>
        </div>
      </div>

      {/* Selo Oficial de Classificação Indicativa (idêntico ao do print do usuário) */}
      <div className="relative z-10 mt-6 mb-2 flex flex-col items-center text-center">
        <div className="text-[10px] uppercase font-bold text-white/90 tracking-wider mb-1.5 drop-shadow-sm">
          Classificação Indicativa: 16 Anos
        </div>

        <div className="bg-white rounded-md px-4 py-1.5 flex items-center gap-3 shadow-xl border border-white/30">
          <div className="w-8 h-8 rounded bg-[#d91e18] text-white font-black text-base flex items-center justify-center shrink-0 shadow-inner">
            16
          </div>
          <div className="text-left text-[11px] text-zinc-900 leading-tight">
            <span className="font-bold block">Violência</span>
          </div>
        </div>

        <div className="text-[10px] text-zinc-400 mt-1.5 drop-shadow-sm max-w-sm leading-tight">
          Interação entre usuários • Compras no jogo (Inclui itens aleatórios)
        </div>
      </div>

      {/* =========================================================================
       * MODAL: Entrada Rápida (1-Click Teste para Desenvolvedor & Criador)
       * ========================================================================= */}
      {showQuickLoginModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-[#232527] border border-[#393b3d] rounded-2xl p-6 max-w-sm w-full space-y-4 shadow-2xl text-white">
            <div className="flex items-center justify-between border-b border-zinc-700/60 pb-3">
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-bold">Entrada Rápida</h3>
              </div>
              <button
                onClick={() => setShowQuickLoginModal(false)}
                className="text-zinc-400 hover:text-white p-1 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-zinc-300 leading-relaxed">
              Selecione uma conta de teste cadastrada para preencher e entrar instantaneamente:
            </p>

            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={() => handleQuickAccountSelect('buyer')}
                className="w-full p-3 rounded-xl bg-[#2e3136] hover:bg-[#393b3d] border border-zinc-700 text-left transition-all flex items-center justify-between cursor-pointer group"
              >
                <div>
                  <span className="font-bold text-xs text-white block group-hover:text-blue-400">
                    Pedro Lucas (Comprador)
                  </span>
                  <span className="text-[10px] text-zinc-400 font-mono">
                    pedroldima52@gmail.com
                  </span>
                </div>
                <UserCheck className="w-4 h-4 text-zinc-400 group-hover:text-blue-400" />
              </button>

              <button
                type="button"
                onClick={() => handleQuickAccountSelect('creator')}
                className="w-full p-3 rounded-xl bg-[#2e3136] hover:bg-[#393b3d] border border-zinc-700 text-left transition-all flex items-center justify-between cursor-pointer group"
              >
                <div>
                  <span className="font-bold text-xs text-white block group-hover:text-emerald-400">
                    Douglas (Criador UGC)
                  </span>
                  <span className="text-[10px] text-zinc-400 font-mono">
                    douglas009nunes@gmail.com
                  </span>
                </div>
                <UserCheck className="w-4 h-4 text-zinc-400 group-hover:text-emerald-400" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                handleSubmit();
                setShowQuickLoginModal(false);
              }}
              className="w-full py-2.5 rounded-lg bg-white text-zinc-950 font-bold text-xs hover:bg-zinc-200 transition-colors cursor-pointer"
            >
              Confirmar e Entrar
            </button>
          </div>
        </div>
      )}

      {/* =========================================================================
       * MODAL: Código Único por E-mail
       * ========================================================================= */}
      {showEmailCodeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-[#232527] border border-[#393b3d] rounded-2xl p-6 max-w-sm w-full space-y-4 shadow-2xl text-white">
            <div className="flex items-center justify-between border-b border-zinc-700/60 pb-3">
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-blue-400" />
                <h3 className="text-sm font-bold">Código de Acesso Rápido</h3>
              </div>
              <button
                onClick={() => {
                  setShowEmailCodeModal(false);
                  setCodeSentSuccess(false);
                }}
                className="text-zinc-400 hover:text-white p-1 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {codeSentSuccess ? (
              <div className="p-3.5 rounded-xl bg-[#14301d] border border-[#235e35] text-[#7ee79d] text-xs space-y-1">
                <span className="font-bold block">✓ Código de 6 dígitos enviado!</span>
                <p className="text-[11px] text-zinc-300">
                  Verifique a caixa de entrada do seu e-mail cadastrado para autorizar a sessão.
                </p>
              </div>
            ) : (
              <>
                <p className="text-xs text-zinc-300 leading-relaxed">
                  Digite seu e-mail para receber um código de login sem precisar da sua senha:
                </p>

                <div>
                  <input
                    type="email"
                    value={codeEmailInput || identifier}
                    onChange={(e) => setCodeEmailInput(e.target.value)}
                    placeholder="nome@email.com"
                    className="w-full h-10 px-3.5 rounded-lg bg-[#393b3d] text-white placeholder-[#8c9298] text-xs border border-transparent focus:border-zinc-400 focus:outline-none"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setCodeSentSuccess(true)}
                  className="w-full py-2.5 rounded-lg bg-[#393b3d] hover:bg-[#484a4e] border border-zinc-400 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  Enviar Código
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* =========================================================================
       * MODAL: Esqueceu a Senha ou Nome de Usuário
       * ========================================================================= */}
      {showForgotPasswordModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-[#232527] border border-[#393b3d] rounded-2xl p-6 max-w-sm w-full space-y-4 shadow-2xl text-white">
            <div className="flex items-center justify-between border-b border-zinc-700/60 pb-3">
              <div className="flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-zinc-300" />
                <h3 className="text-sm font-bold">Recuperar Conta</h3>
              </div>
              <button
                onClick={() => setShowForgotPasswordModal(false)}
                className="text-zinc-400 hover:text-white p-1 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-zinc-300 leading-relaxed">
              Para recuperar seu acesso ao Marketplace Roblox, solicite ao administrador do sistema ou utilize
              o seu e-mail cadastrado na plataforma.
            </p>

            <div className="p-3 rounded-xl bg-[#2e3136] border border-zinc-700 text-[11px] text-zinc-300">
              💡 Dica de Teste: As contas padrão do sistema utilizam a senha <strong>123456</strong>.
            </div>

            <button
              type="button"
              onClick={() => setShowForgotPasswordModal(false)}
              className="w-full py-2 rounded-lg bg-white text-zinc-950 font-bold text-xs hover:bg-zinc-200 transition-colors cursor-pointer"
            >
              Fechar
            </button>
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
        <div className="min-h-screen w-full flex items-center justify-center bg-black text-white">
          <Loader2 className="w-8 h-8 animate-spin text-zinc-400" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
