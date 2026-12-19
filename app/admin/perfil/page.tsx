'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { AdminPageHeader, adminButton } from '@/components/admin/admin-page';
import { TbArrowLeft, TbCamera, TbCheck, TbEdit, TbExternalLink, TbLoader2, TbDeviceFloppy, TbShieldCheck, TbShoppingBag } from 'react-icons/tb';
import { SellerPayoutCard } from '@/components/seller/profile/seller-payout-card';
import { useAuth } from '@/context/auth-context';
import { resolveFileUrl, updateProfile, uploadImage } from '@/lib/api';

export default function AdminProfilePage() {
  const { user, updateUser } = useAuth();
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Estados de Edição do Perfil de Vendedor e Dados Bancários
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isUploadingBanner, setIsUploadingBanner] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [draftBio, setDraftBio] = useState<string>();
  const [draftPortfolio, setDraftPortfolio] = useState<string>();
  const editBio = draftBio ?? user?.bio ?? '';
  const editRobloxProfile = draftPortfolio ?? user?.roblox_profile_url ?? '';
  const editBannerUrl = user?.banner_url ?? '';
  const editAvatarUrl = user?.avatar_url ?? '';

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const isProfileBusy = isSavingProfile || isUploadingBanner || isUploadingAvatar;

  const resetProfileFields = () => {
    setDraftBio(undefined);
    setDraftPortfolio(undefined);
  };

  // Upload direto do banner a partir de arquivo
  const handleBannerUpload = async (file: File) => {
    setIsUploadingBanner(true);
    try {
      const res = await uploadImage(file);
      const updated = await updateProfile({ banner_url: res.url });
      if (!updated?.success || !updated.data) throw new Error('O servidor não confirmou a atualização.');
      updateUser(updated.data);
      showToast('Banner do perfil atualizado com sucesso!');
    } catch (err: unknown) {
      const e = err as { message?: string };
      showToast(e.message || 'Erro ao enviar foto do banner.');
    } finally {
      setIsUploadingBanner(false);
    }
  };

  // Upload direto do avatar a partir de arquivo
  const handleAvatarUpload = async (file: File) => {
    setIsUploadingAvatar(true);
    try {
      const res = await uploadImage(file);
      const updated = await updateProfile({ avatar_url: res.url });
      if (!updated?.success || !updated.data) throw new Error('O servidor não confirmou a atualização.');
      updateUser(updated.data);
      showToast('Foto do perfil atualizada com sucesso!');
    } catch (err: unknown) {
      const e = err as { message?: string };
      showToast(e.message || 'Erro ao enviar foto de perfil.');
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  // Salvar perfil e dados de recebimento
  const handleSaveProfile = async () => {
    setIsSavingProfile(true);
    try {
      const updatedData = {
        bio: editBio,
        roblox_profile_url: editRobloxProfile,
      };

      const res = await updateProfile(updatedData);
      if (!res?.success || !res.data) {
        throw new Error(res?.message || 'O servidor não confirmou as alterações.');
      }
      updateUser(res.data);

      resetProfileFields();
      showToast('Dados do perfil salvos com sucesso!');
    } catch (err: unknown) {
      const error = err as { message?: string };
      showToast(error.message || 'Erro ao atualizar o perfil.');
    } finally {
      setIsSavingProfile(false);
    }
  };

  return (
    <div className="text-foreground">
      <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-6 sm:px-6 sm:py-8">
        <AdminPageHeader
          title="Perfil e repasses"
          badge={
            <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[11px] font-medium text-emerald-700">
              <TbShieldCheck aria-hidden="true" className="size-3" />
              Verificado
            </span>
          }
          description="Edite sua vitrine pública e cadastre a conta bancária para receber seus pagamentos."
          actions={
            <>
              <Link href="/admin/dashboard" className={adminButton.secondary}>
                <TbArrowLeft aria-hidden="true" className="size-3.5" />
                Painel geral
              </Link>
              <Link href="/client/home" className={adminButton.secondary}>
                <TbShoppingBag aria-hidden="true" className="size-3.5" />
                Ver vitrine
              </Link>
            </>
          }
        />

        <div className="rounded-xl border border-border bg-card overflow-hidden shadow-xs relative">
          <div className="h-36 sm:h-52 w-full bg-slate-900 relative overflow-hidden group/banner">
            {editBannerUrl ? (
              <img
                src={resolveFileUrl(editBannerUrl)}
                alt="Banner do Vendedor"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full opacity-25 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:16px_16px]" />
            )}

            <label className="absolute top-3 left-3 px-3 py-1.5 rounded-lg bg-black/60 hover:bg-black/80 text-white text-xs font-semibold flex items-center gap-1.5 backdrop-blur-sm shadow-xs transition-all cursor-pointer">
              {isUploadingBanner ? (
                <TbLoader2 className="w-3.5 h-3.5 animate-spin text-indigo-400" />
              ) : (
                <TbCamera className="w-3.5 h-3.5 text-indigo-300" />
              )}
              <span>{isUploadingBanner ? 'Enviando Banner...' : 'Alterar Banner'}</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                disabled={isUploadingBanner}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleBannerUpload(file);
                }}
              />
            </label>

          </div>

          <div className="p-6 sm:p-8 pt-0 relative">
            <div className="flex flex-col sm:flex-row items-center sm:items-end justify-between gap-6 -mt-12 sm:-mt-14 mb-6">
              <div className="flex flex-col sm:flex-row items-center sm:items-end gap-5 text-center sm:text-left">
                <div className="relative group/avatar">

                  <div className="w-24 h-24 rounded-xl bg-primary text-white flex items-center justify-center text-4xl font-semibold shadow-lg shrink-0 overflow-hidden ring-4 ring-white">
                    {editAvatarUrl || user?.avatar_url ? (
                      <img
                        src={resolveFileUrl(editAvatarUrl || user?.avatar_url || '')}
                        alt={user?.username || 'Vendedor'}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span>{user?.username?.[0]?.toUpperCase() || 'V'}</span>
                    )}
                  </div>

                  <label
                    className="absolute inset-0 bg-black/60 rounded-xl opacity-0 group-hover/avatar:opacity-100 flex flex-col items-center justify-center text-white text-[10px] font-semibold transition-opacity cursor-pointer ring-4 ring-white"
                    title="Alterar foto de perfil"
                  >
                    {isUploadingAvatar ? (
                      <TbLoader2 className="w-5 h-5 animate-spin mb-1 text-indigo-400" />
                    ) : (
                      <TbCamera className="w-5 h-5 mb-1" />
                    )}

                    <span>{isUploadingAvatar ? 'Enviando...' : 'Trocar Foto'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      disabled={isUploadingAvatar}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleAvatarUpload(file);
                      }}
                    />
                  </label>

                </div>

                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                    <h2 className="text-2xl font-semibold text-foreground">{user?.username || 'Vendedor UGC'}</h2>
                    <span className="px-3 py-0.5 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-700 border border-indigo-200">
                      {user?.role === 'creator'
                        ? 'Criador UGC / Vendedor'
                        : user?.role === 'admin'
                          ? 'Administrador'
                          : 'Comprador'}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      Loja Ativa
                    </span>
                  </div>

                  <p className="text-xs text-muted-foreground max-w-xl leading-relaxed">
                    {editBio}
                  </p>
                </div>

              </div>

              <div className="flex flex-wrap gap-2 shrink-0">
                <Link
                  href={`/client/vendedor/${user?.user_id || 'starbby'}`}
                  target="_blank"
                  className="px-4 py-2 rounded-lg border border-indigo-200 hover:bg-indigo-50 text-indigo-700 text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-xs"
                  title="Abrir página pública do vendedor exatamente como os clientes veem"
                >
                  <TbExternalLink className="w-3.5 h-3.5" />
                  <span>Ver Como Cliente</span>
                </Link>
              </div>

            </div>
          </div>
        </div>
        <div id="editor-perfil-vendedor" className="space-y-4 text-foreground">
          <fieldset disabled={isProfileBusy} className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
            <aside aria-labelledby="titulo-conta-vendedor" className="min-w-0 space-y-5">
              <section className="rounded-xl border border-border bg-input p-5 shadow-xs">
                <h2 id="titulo-conta-vendedor" className="mb-3 text-sm font-semibold">Dados da conta</h2>
                <dl className="space-y-3 text-sm">
                  <div>
                    <dt className="text-xs text-muted-foreground">Nome de usuário</dt>
                    <dd className="break-words font-medium">{user?.username || '—'}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">E-mail da conta</dt>
                    <dd className="break-words font-medium">{user?.email || '—'}</dd>
                  </div>
                </dl>
              </section>
              <SellerPayoutCard key={user?.user_id} />
            </aside>

            <section aria-labelledby="titulo-sobre-vendedor" className="min-w-0 space-y-4 rounded-xl border border-border bg-input p-5 shadow-xs">
              <h2 id="titulo-sobre-vendedor" className="flex items-center gap-2 text-sm font-semibold">
                <TbEdit className="size-4 text-indigo-600" />
                Sobre o vendedor
              </h2>
              {/* Bio e Portfólio / Redes */}
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-semibold text-foreground block mb-1">
                    Biografia / Descrição da Loja
                  </label>
                  <textarea
                    rows={3}
                    value={editBio}
                    onChange={(e) => setDraftBio(e.target.value)}
                    placeholder="Conte sobre seus modelos 3D, estilo de criação e itens..."
                    className="w-full p-3 rounded-xl bg-muted border border-border text-xs text-foreground focus:outline-none focus:border-ring resize-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-foreground block mb-1">
                    Portfólio / Site Oficial ou Rede Social (Opcional)
                  </label>
                  <input
                    type="url"
                    value={editRobloxProfile}
                    onChange={(e) => setDraftPortfolio(e.target.value)}
                    placeholder="https://seusite.com ou @perfil"
                    className="w-full px-3 py-2 rounded-lg bg-muted border border-border text-xs text-foreground focus:outline-none focus:border-ring"
                  />
                </div>
              </div>
            </section>
          </fieldset>

          <div className="flex shrink-0 flex-wrap items-center justify-end gap-3 p-2">
            <button
              type="button"
              onClick={resetProfileFields}
              disabled={isProfileBusy}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-muted-foreground hover:bg-muted cursor-pointer transition-colors"
            >
              Descartar alterações
            </button>
            <button
              type="button"
              onClick={handleSaveProfile}
              disabled={isProfileBusy}
              className="px-5 py-2.5 rounded-lg bg-primary hover:bg-indigo-700 text-white text-xs font-semibold flex items-center gap-2 transition-all shadow-xs cursor-pointer disabled:opacity-50"
            >
              {isSavingProfile ? (
                <>
                  <TbLoader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Salvando Alterações...</span>
                </>
              ) : (
                <>
                  <TbDeviceFloppy className="w-3.5 h-3.5" />
                  <span>Salvar alterações</span>
                </>
              )}
            </button>
          </div>
        </div>

      </div>

      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom-5 fade-in duration-200">
          <div className="px-4 py-2.5 rounded-lg bg-white border border-indigo-200 text-indigo-800 text-xs font-semibold shadow-xl flex items-center gap-2">
            <TbCheck className="w-4 h-4 text-emerald-600" />
            <span>{toastMessage}</span>
          </div>
        </div>
      )}

    </div>
  );
}