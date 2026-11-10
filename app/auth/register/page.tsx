'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  User,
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
  ShoppingBag,
  Palette,
  Image as ImageIcon,
  HelpCircle,
  Upload,
  Camera,
  Trash2,
} from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import { uploadImage, resolveFileUrl } from '@/lib/api';

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useAuth();

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState<'buyer' | 'creator'>('buyer');
  const [robloxUserId, setRobloxUserId] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Verificador rápido de força de senha
  const getPasswordStrength = (pass: string) => {
    let score = 0;
    if (pass.length >= 6) score++;
    if (pass.length >= 8) score++;
    if (/[A-Z]/.test(pass)) score++;
    if (/[0-9]/.test(pass)) score++;
    if (/[^A-Za-z0-9]/.test(pass)) score++;
    return score;
  };
  const strengthScore = getPasswordStrength(password);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    // Validações
    if (!username.trim() || !email.trim() || !password) {
      setErrorMessage('Por favor, preencha todos os campos obrigatórios (*).');
      return;
    }

    if (username.length < 3) {
      setErrorMessage('O nome de usuário deve ter pelo menos 3 caracteres.');
      return;
    }

    if (password.length < 6) {
      setErrorMessage('A senha deve conter no mínimo 6 caracteres.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage('As senhas digitadas não coincidem.');
      return;
    }

    if (!acceptTerms) {
      setErrorMessage('Você deve concordar com os Termos de Serviço para continuar.');
      return;
    }

    setIsLoading(true);

    try {
      const payload = {
        username: username.trim(),
        email: email.trim().toLowerCase(),
        password,
        role,
        roblox_user_id: robloxUserId.trim() || undefined,
        avatar_url: avatarUrl.trim() || undefined,
      };

      const user = await register(payload);

      setSuccessMessage(
        role === 'creator'
          ? `Conta de Criador UGC criada com sucesso! Bem-vindo(a), ${user.username}!`
          : `Conta de Comprador criada com sucesso! Bem-vindo(a), ${user.username}!`
      );

      setTimeout(() => {
        if (user.role === 'admin' || user.role === 'creator') {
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
    <main className="min-h-screen w-full flex bg-slate-50 text-slate-900 relative overflow-hidden py-10">
      {/* Luzes de fundo decorativas suaves em tons claros */}
      <div className="absolute top-[-15%] right-[-10%] w-[500px] h-[500px] rounded-full bg-violet-200/35 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-15%] left-[-10%] w-[500px] h-[500px] rounded-full bg-indigo-200/35 blur-[120px] pointer-events-none" />

      <div className="flex-1 flex flex-col justify-center items-center px-4 sm:px-6 lg:px-8 z-10">
        <div className="w-full max-w-xl">
          {/* Logo e cabeçalho */}
          <div className="text-center mb-8">
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:border-indigo-400 hover:text-indigo-600 transition-colors mb-4 shadow-xs"
            >
              <span>UGC Marketplace</span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            </Link>

            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Crie sua Conta no Marketplace
            </h1>
            <p className="mt-2 text-sm text-slate-500 max-w-md mx-auto">
              Junte-se à maior comunidade de criadores e compradores de modelos 3D e itens digitais.
            </p>
          </div>

          {/* Card do Formulário */}
          <div className="bg-white rounded-3xl p-6 sm:p-9 border border-slate-200/90 shadow-xl shadow-slate-200/50">
            {/* Mensagem de Erro */}
            {errorMessage && (
              <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-start gap-3 animate-in fade-in duration-200">
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                <div className="flex-1 leading-relaxed font-medium">{errorMessage}</div>
              </div>
            )}

            {/* Mensagem de Sucesso */}
            {successMessage && (
              <div className="mb-6 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-start gap-3 animate-in fade-in duration-200">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div className="flex-1 leading-relaxed font-medium">{successMessage}</div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Seletor de Tipo de Perfil (Role) */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2.5">
                  Como você quer usar a plataforma?
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setRole('buyer')}
                    className={`p-3.5 rounded-2xl border text-left flex flex-col gap-1 transition-all cursor-pointer ${role === 'buyer'
                      ? 'border-indigo-600 bg-indigo-50/80 shadow-xs'
                      : 'border-slate-200 bg-slate-50 hover:bg-slate-100 hover:border-slate-300'
                      }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <ShoppingBag
                          className={`w-4 h-4 ${role === 'buyer' ? 'text-indigo-600 font-bold' : 'text-slate-400'
                            }`}
                        />
                        <span className={`text-sm font-bold ${role === 'buyer' ? 'text-indigo-900' : 'text-slate-800'}`}>
                          Comprador
                        </span>
                      </div>
                      {role === 'buyer' && (
                        <span className="w-2 h-2 rounded-full bg-indigo-600" />
                      )}
                    </div>
                    <p className="text-xs text-slate-500">
                      Adquirir modelos 3D, cosméticos e ativos digitais exclusivos.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRole('creator')}
                    className={`p-3.5 rounded-2xl border text-left flex flex-col gap-1 transition-all cursor-pointer ${role === 'creator'
                      ? 'border-violet-600 bg-violet-50/80 shadow-xs'
                      : 'border-slate-200 bg-slate-50 hover:bg-slate-100 hover:border-slate-300'
                      }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Palette
                          className={`w-4 h-4 ${role === 'creator' ? 'text-violet-600 font-bold' : 'text-slate-400'
                            }`}
                        />
                        <span className={`text-sm font-bold ${role === 'creator' ? 'text-violet-900' : 'text-slate-800'}`}>
                          Criador UGC / Vendedor
                        </span>
                      </div>
                      {role === 'creator' && (
                        <span className="w-2 h-2 rounded-full bg-violet-600" />
                      )}
                    </div>
                    <p className="text-xs text-slate-500">
                      Publicar modelos 3D, ver relatórios de vendas e faturar.
                    </p>
                  </button>
                </div>
              </div>

              {/* Informações Básicas (Username + E-mail) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="username"
                    className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2"
                  >
                    Nome de Usuário *
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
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
                      placeholder="ex: criador_digital"
                      autoComplete="username"
                      disabled={isLoading}
                      className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-all disabled:opacity-60"
                    />
                  </div>
                  <span className="text-[11px] text-slate-500 mt-1 block">
                    Mínimo 3 caracteres (sem espaços)
                  </span>
                </div>

                <div>
                  <label
                    htmlFor="email"
                    className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2"
                  >
                    E-mail *
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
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
                      className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-all disabled:opacity-60"
                    />
                  </div>
                  <span className="text-[11px] text-slate-500 mt-1 block">
                    Usado para confirmações e login
                  </span>
                </div>
              </div>

              {/* Campos Opcionais de Contato / Identificação */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label
                      htmlFor="robloxUserId"
                      className="block text-xs font-semibold text-slate-700 uppercase tracking-wider"
                    >
                      ID / Contato Externo <span className="text-slate-400 font-normal lowercase">(opcional)</span>
                    </label>
                  </div>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Gamepad2 className="w-4 h-4" />
                    </div>
                    <input
                      id="robloxUserId"
                      type="text"
                      maxLength={50}
                      value={robloxUserId}
                      onChange={(e) => setRobloxUserId(e.target.value)}
                      placeholder="Ex: @seu_perfil ou ID"
                      disabled={isLoading}
                      className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-all disabled:opacity-60"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                    Foto de Perfil <span className="text-slate-400 font-normal lowercase">(por arquivo, opcional)</span>
                  </label>

                  {avatarUrl ? (
                    <div className="flex items-center gap-3 p-2 rounded-xl bg-slate-50 border border-slate-200">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={resolveFileUrl(avatarUrl)}
                        alt="Foto de Perfil"
                        className="w-10 h-10 rounded-xl object-cover border border-slate-200 bg-white"
                      />
                      <div className="flex-1 min-w-0">
                        <span className="text-[11px] font-bold text-emerald-600 block">
                          ✓ Foto Carregada
                        </span>
                        <span className="text-[10px] text-slate-400 truncate block">
                          Pronta para o cadastro
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <label className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] font-bold cursor-pointer transition-colors">
                          <span>Trocar</span>
                          <input
                            type="file"
                            accept="image/*"
                            disabled={isUploadingAvatar || isLoading}
                            className="hidden"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              setIsUploadingAvatar(true);
                              setErrorMessage(null);
                              try {
                                const res = await uploadImage(file);
                                setAvatarUrl(res.url);
                              } catch (err: unknown) {
                                const error = err as { message?: string };
                                setErrorMessage(error?.message || 'Falha ao enviar foto de perfil.');
                              } finally {
                                setIsUploadingAvatar(false);
                              }
                            }}
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => setAvatarUrl('')}
                          disabled={isUploadingAvatar || isLoading}
                          className="p-1 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                          title="Remover foto"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <label
                      className={`w-full py-2.5 px-3.5 rounded-xl border border-dashed border-slate-300 hover:border-indigo-500 hover:bg-indigo-50/40 text-slate-600 hover:text-indigo-600 transition-all flex items-center justify-center gap-2 cursor-pointer text-xs font-semibold ${isUploadingAvatar ? 'opacity-60 pointer-events-none' : ''
                        }`}
                    >
                      {isUploadingAvatar ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
                          <span>Enviando arquivo de imagem...</span>
                        </>
                      ) : (
                        <>
                          <Camera className="w-4 h-4 text-slate-400 group-hover:text-indigo-600" />
                          <span>Escolher Foto do Computador (PNG, JPG)</span>
                        </>
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        disabled={isUploadingAvatar || isLoading}
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          setIsUploadingAvatar(true);
                          setErrorMessage(null);
                          try {
                            const res = await uploadImage(file);
                            setAvatarUrl(res.url);
                          } catch (err: unknown) {
                            const error = err as { message?: string };
                            setErrorMessage(error?.message || 'Falha ao enviar foto de perfil.');
                          } finally {
                            setIsUploadingAvatar(false);
                          }
                        }}
                      />
                    </label>
                  )}
                </div>
              </div>

              {/* Senhas */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="password"
                    className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2"
                  >
                    Senha *
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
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
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-all disabled:opacity-60"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      tabIndex={-1}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  {/* Barra de força da senha */}
                  {password && (
                    <div className="mt-2">
                      <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden flex gap-1">
                        <div
                          className={`h-full transition-all duration-300 rounded-full ${strengthScore <= 1
                            ? 'w-1/3 bg-rose-500'
                            : strengthScore <= 3
                              ? 'w-2/3 bg-amber-500'
                              : 'w-full bg-emerald-500'
                            }`}
                        />
                      </div>
                      <span className="text-[10px] text-slate-500 mt-1 block font-medium">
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
                    className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2"
                  >
                    Confirmar Senha *
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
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
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-all disabled:opacity-60"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      tabIndex={-1}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                  {confirmPassword && password !== confirmPassword && (
                    <span className="text-[11px] text-rose-600 mt-1 block font-medium">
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
                    className="w-4 h-4 mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 focus:ring-offset-white"
                  />
                  <span className="text-xs text-slate-600 leading-relaxed">
                    Li e concordo com os{' '}
                    <a
                      href="#"
                      onClick={(e) => {
                        e.preventDefault();
                        alert('Termos de Uso da Plataforma: Respeite as diretrizes da comunidade e as regras de propriedade intelectual.');
                      }}
                      className="text-indigo-600 hover:text-indigo-800 font-semibold underline"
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
                className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white text-sm font-semibold shadow-lg shadow-indigo-600/25 active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed"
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
                <div className="w-full border-t border-slate-200" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-white px-3 text-slate-400 font-semibold">Já possui uma conta?</span>
              </div>
            </div>

            {/* Link para Login */}
            <Link
              href="/auth/login"
              className="w-full py-3 px-4 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-sm font-semibold transition-all flex items-center justify-center gap-2 text-center shadow-xs"
            >
              <span>Fazer login com conta existente</span>
              <Sparkles className="w-4 h-4 text-indigo-600" />
            </Link>
          </div>

          {/* Rodapé */}
          <div className="mt-8 text-center text-xs text-slate-500 font-medium">
            Cadastre-se com segurança • Sincronização direta com a API do Marketplace Fastify
          </div>
        </div>
      </div>
    </main>
  );
}
