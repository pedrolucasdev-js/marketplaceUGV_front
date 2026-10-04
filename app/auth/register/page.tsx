'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  ArrowRight,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Sparkles,
  Gamepad2,
  ShoppingBag,
  Palette,
  Image as ImageIcon,
  HelpCircle,
} from 'lucide-react';
import { useAuth } from '@/context/auth-context';

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useAuth();

  // Campos do formulário
  const [role, setRole] = useState<'buyer' | 'creator'>('buyer');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [robloxUserId, setRobloxUserId] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(false);

  // Estados de visualização e feedback
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Avaliação simples de força de senha
  const getPasswordStrength = () => {
    if (!password) return 0;
    let score = 0;
    if (password.length >= 6) score += 1;
    if (password.length >= 8) score += 1;
    if (/[A-Z]/.test(password)) score += 1;
    if (/[0-9]/.test(password)) score += 1;
    if (/[^A-Za-z0-9]/.test(password)) score += 1;
    return score;
  };

  const strengthScore = getPasswordStrength();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const cleanUsername = username.trim();
    const cleanEmail = email.trim().toLowerCase();

    // Validações no frontend antes de bater na API
    if (cleanUsername.length < 3 || cleanUsername.length > 50) {
      setErrorMessage('O nome de usuário deve ter entre 3 e 50 caracteres.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      setErrorMessage('Por favor, informe um endereço de e-mail válido.');
      return;
    }

    if (password.length < 6) {
      setErrorMessage('A senha deve ter no mínimo 6 caracteres.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage('As senhas digitadas não coincidem.');
      return;
    }

    if (!acceptTerms) {
      setErrorMessage('Você deve concordar com os Termos e Políticas da Plataforma.');
      return;
    }

    setIsLoading(true);

    try {
      const user = await register({
        username: cleanUsername,
        email: cleanEmail,
        password,
        role,
        roblox_user_id: robloxUserId.trim() || null,
        avatar_url: avatarUrl.trim() || null,
      });

      setSuccessMessage(`Conta criada com sucesso! Bem-vindo(a), ${user.username}!`);

      setTimeout(() => {
        if (user.role === 'admin') {
          router.push('/admin/dashboard');
        } else {
          router.push('/client/home');
        }
      }, 1200);
    } catch (err: unknown) {
      const error = err as { message?: string; statusCode?: number };
      if (error.statusCode === 409) {
        setErrorMessage(
          error.message || 'Já existe uma conta com este e-mail ou nome de usuário.'
        );
      } else {
        setErrorMessage(
          error.message || 'Não foi possível cadastrar a conta. Verifique os dados e tente novamente.'
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="min-h-screen w-full flex bg-[#09090b] text-zinc-100 bg-mesh-pattern relative overflow-hidden py-10">
      {/* Luzes de fundo decorativas */}
      <div className="absolute top-[-15%] right-[-10%] w-[500px] h-[500px] rounded-full bg-violet-600/15 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-15%] left-[-10%] w-[500px] h-[500px] rounded-full bg-indigo-600/15 blur-[120px] pointer-events-none" />

      <div className="flex-1 flex flex-col justify-center items-center px-4 sm:px-6 lg:px-8 z-10">
        <div className="w-full max-w-xl">
          {/* Logo e cabeçalho */}
          <div className="text-center mb-8">
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-zinc-900/80 border border-zinc-800 text-xs font-medium text-zinc-300 hover:border-zinc-700 transition-colors mb-4"
            >
              <Gamepad2 className="w-4 h-4 text-violet-400" />
              <span>UGC Marketplace</span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            </Link>

            <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Crie sua Conta no Marketplace
            </h1>
            <p className="mt-2 text-sm text-zinc-400 max-w-md mx-auto">
              Junte-se à maior comunidade de criadores e compradores de itens UGC para Roblox.
            </p>
          </div>

          {/* Card do Formulário */}
          <div className="glass-card rounded-2xl p-6 sm:p-9 backdrop-blur-xl">
            {/* Mensagem de Erro */}
            {errorMessage && (
              <div className="mb-6 p-4 rounded-xl bg-red-950/40 border border-red-800/60 text-red-300 text-sm flex items-start gap-3 animate-in fade-in duration-200">
                <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                <div className="flex-1 leading-relaxed">{errorMessage}</div>
              </div>
            )}

            {/* Mensagem de Sucesso */}
            {successMessage && (
              <div className="mb-6 p-4 rounded-xl bg-emerald-950/40 border border-emerald-800/60 text-emerald-300 text-sm flex items-start gap-3 animate-in fade-in duration-200">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div className="flex-1 leading-relaxed">{successMessage}</div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Seletor de Tipo de Perfil (Role) */}
              <div>
                <label className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-2.5">
                  Como você quer usar a plataforma?
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setRole('buyer')}
                    className={`p-3.5 rounded-xl border text-left flex flex-col gap-1 transition-all cursor-pointer ${
                      role === 'buyer'
                        ? 'border-indigo-500 bg-indigo-500/10 shadow-lg shadow-indigo-500/10'
                        : 'border-zinc-800 bg-zinc-900/50 hover:border-zinc-700 hover:bg-zinc-900'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <ShoppingBag
                          className={`w-4 h-4 ${
                            role === 'buyer' ? 'text-indigo-400' : 'text-zinc-400'
                          }`}
                        />
                        <span className="text-sm font-bold text-white">Comprador</span>
                      </div>
                      {role === 'buyer' && (
                        <span className="w-2 h-2 rounded-full bg-indigo-400" />
                      )}
                    </div>
                    <p className="text-xs text-zinc-400">
                      Adquirir cosméticos e skins para personalizar seu avatar.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRole('creator')}
                    className={`p-3.5 rounded-xl border text-left flex flex-col gap-1 transition-all cursor-pointer ${
                      role === 'creator'
                        ? 'border-violet-500 bg-violet-500/10 shadow-lg shadow-violet-500/10'
                        : 'border-zinc-800 bg-zinc-900/50 hover:border-zinc-700 hover:bg-zinc-900'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Palette
                          className={`w-4 h-4 ${
                            role === 'creator' ? 'text-violet-400' : 'text-zinc-400'
                          }`}
                        />
                        <span className="text-sm font-bold text-white">Criador UGC</span>
                      </div>
                      {role === 'creator' && (
                        <span className="w-2 h-2 rounded-full bg-violet-400" />
                      )}
                    </div>
                    <p className="text-xs text-zinc-400">
                      Publicar modelos 3D, vender coleções e lucrar com seus itens.
                    </p>
                  </button>
                </div>
              </div>

              {/* Informações Básicas (Username + E-mail) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="username"
                    className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-2"
                  >
                    Nome de Usuário *
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
                      <User className="w-4 h-4" />
                    </div>
                    <input
                      id="username"
                      type="text"
                      required
                      minLength={3}
                      maxLength={50}
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="ex: roblox_creator"
                      autoComplete="username"
                      disabled={isLoading}
                      className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-zinc-900/90 border border-zinc-800 text-zinc-100 placeholder-zinc-500 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500 transition-all disabled:opacity-60"
                    />
                  </div>
                  <span className="text-[11px] text-zinc-500 mt-1 block">
                    Mínimo 3 caracteres (sem espaços)
                  </span>
                </div>

                <div>
                  <label
                    htmlFor="email"
                    className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-2"
                  >
                    E-mail *
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
                      <Mail className="w-4 h-4" />
                    </div>
                    <input
                      id="email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="seu@email.com"
                      autoComplete="email"
                      disabled={isLoading}
                      className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-zinc-900/90 border border-zinc-800 text-zinc-100 placeholder-zinc-500 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500 transition-all disabled:opacity-60"
                    />
                  </div>
                  <span className="text-[11px] text-zinc-500 mt-1 block">
                    Usado para confirmações e login
                  </span>
                </div>
              </div>

              {/* Campos Opcionais de Integração Roblox */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label
                      htmlFor="robloxUserId"
                      className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider"
                    >
                      Roblox User ID <span className="text-zinc-500 font-normal lowercase">(opcional)</span>
                    </label>
                    <div
                      title="O seu ID numérico do perfil do Roblox (encontrado na URL do seu perfil no site do Roblox)"
                      className="cursor-help text-zinc-500 hover:text-zinc-400"
                    >
                      <HelpCircle className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
                      <Gamepad2 className="w-4 h-4" />
                    </div>
                    <input
                      id="robloxUserId"
                      type="text"
                      maxLength={50}
                      value={robloxUserId}
                      onChange={(e) => setRobloxUserId(e.target.value.replace(/[^0-9]/g, ''))}
                      placeholder="Ex: 123456789"
                      disabled={isLoading}
                      className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-zinc-900/90 border border-zinc-800 text-zinc-100 placeholder-zinc-500 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500 transition-all disabled:opacity-60"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="avatarUrl"
                    className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-2"
                  >
                    Foto de Perfil URL <span className="text-zinc-500 font-normal lowercase">(opcional)</span>
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
                      <ImageIcon className="w-4 h-4" />
                    </div>
                    <input
                      id="avatarUrl"
                      type="url"
                      maxLength={255}
                      value={avatarUrl}
                      onChange={(e) => setAvatarUrl(e.target.value)}
                      placeholder="https://..."
                      disabled={isLoading}
                      className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-zinc-900/90 border border-zinc-800 text-zinc-100 placeholder-zinc-500 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500 transition-all disabled:opacity-60"
                    />
                  </div>
                </div>
              </div>

              {/* Senhas */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="password"
                    className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-2"
                  >
                    Senha *
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                      autoComplete="new-password"
                      disabled={isLoading}
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-zinc-900/90 border border-zinc-800 text-zinc-100 placeholder-zinc-500 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500 transition-all disabled:opacity-60"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      tabIndex={-1}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-zinc-500 hover:text-zinc-300 transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  {/* Barra de força da senha */}
                  {password && (
                    <div className="mt-2">
                      <div className="h-1.5 w-full bg-zinc-800 rounded-full overflow-hidden flex gap-1">
                        <div
                          className={`h-full transition-all duration-300 rounded-full ${
                            strengthScore <= 1
                              ? 'w-1/3 bg-red-500'
                              : strengthScore <= 3
                              ? 'w-2/3 bg-amber-500'
                              : 'w-full bg-emerald-500'
                          }`}
                        />
                      </div>
                      <span className="text-[10px] text-zinc-400 mt-1 block">
                        {strengthScore <= 1
                          ? 'Senha fraca'
                          : strengthScore <= 3
                          ? 'Senha razoável'
                          : 'Senha excelente'}
                      </span>
                    </div>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="confirmPassword"
                    className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-2"
                  >
                    Confirmar Senha *
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-500">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      id="confirmPassword"
                      type={showConfirmPassword ? 'text' : 'password'}
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••••••"
                      autoComplete="new-password"
                      disabled={isLoading}
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-zinc-900/90 border border-zinc-800 text-zinc-100 placeholder-zinc-500 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500 transition-all disabled:opacity-60"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      tabIndex={-1}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-zinc-500 hover:text-zinc-300 transition-colors"
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                  {confirmPassword && password !== confirmPassword && (
                    <span className="text-[11px] text-red-400 mt-1 block">
                      As senhas não coincidem
                    </span>
                  )}
                </div>
              </div>

              {/* Termos de Serviço */}
              <div className="pt-2">
                <label className="flex items-start gap-3 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    required
                    checked={acceptTerms}
                    onChange={(e) => setAcceptTerms(e.target.checked)}
                    className="w-4 h-4 mt-0.5 rounded border-zinc-700 bg-zinc-800 text-violet-600 focus:ring-violet-500 focus:ring-offset-zinc-900"
                  />
                  <span className="text-xs text-zinc-400 leading-relaxed">
                    Li e concordo com os{' '}
                    <a
                      href="#"
                      onClick={(e) => {
                        e.preventDefault();
                        alert('Termos de Uso do UGC Marketplace: Respeite as diretrizes da comunidade Roblox e as regras de propriedade intelectual.');
                      }}
                      className="text-violet-400 hover:text-violet-300 underline"
                    >
                      Termos de Serviço
                    </a>{' '}
                    e as Diretrizes da Comunidade UGC.
                  </span>
                </label>
              </div>

              {/* Botão de Finalizar Cadastro */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-indigo-700 hover:from-violet-700 hover:to-indigo-800 text-white text-sm font-semibold shadow-lg shadow-violet-600/25 active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Criando sua conta...</span>
                  </>
                ) : (
                  <>
                    <span>Concluir Cadastro e Acessar</span>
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
                <span className="bg-[#121217] px-3 text-zinc-500 font-medium">Já possui uma conta?</span>
              </div>
            </div>

            {/* Link para Login */}
            <Link
              href="/auth/login"
              className="w-full py-3 px-4 rounded-xl border border-zinc-800 bg-zinc-900/60 hover:bg-zinc-800/80 hover:border-zinc-700 text-zinc-200 text-sm font-medium transition-all flex items-center justify-center gap-2 text-center"
            >
              <span>Fazer login com conta existente</span>
              <Sparkles className="w-4 h-4 text-indigo-400" />
            </Link>
          </div>

          {/* Rodapé */}
          <div className="mt-8 text-center text-xs text-zinc-500">
            Cadastre-se com segurança • Sincronização direta com a API do Marketplace Fastify
          </div>
        </div>
      </div>
    </main>
  );
}
