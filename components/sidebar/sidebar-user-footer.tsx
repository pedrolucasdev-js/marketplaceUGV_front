'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { TbLogout2, TbLogin2, TbLoader2, TbCamera } from 'react-icons/tb';
import { SidebarFooter as FooterBase } from '@/components/ui/sidebar';
import { useAuth } from '@/context/auth-context';
import { updateProfile, uploadImage, resolveFileUrl } from '@/lib/api';

interface SidebarUserFooterProps {
  isCreatorOrAdmin?: boolean;
}

export function SidebarUserFooter({ isCreatorOrAdmin = false }: SidebarUserFooterProps) {
  const { user, isAuthenticated, logout, updateUser } = useAuth();
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [editAvatarUrl, setEditAvatarUrl] = useState(user?.avatar_url || '');

  useEffect(() => {
    if (user?.avatar_url) {
      setEditAvatarUrl(user.avatar_url);
    }
  }, [user?.avatar_url]);

  const handleAvatarUpload = async (file: File) => {
    setIsUploadingAvatar(true);
    try {
      const res = await uploadImage(file);
      setEditAvatarUrl(res.url);
      await updateProfile({ avatar_url: res.url });
      updateUser({ avatar_url: res.url });
    } catch (err: unknown) {
      console.error('Erro ao subir foto de perfil:', err);
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const currentAvatar = editAvatarUrl || user?.avatar_url;

  return (
    <FooterBase className="mt-auto border-t border-sidebar-border bg-sidebar p-2">
      {isAuthenticated && user ? (
        <div className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 transition-colors hover:bg-sidebar-accent">
          <div className="flex items-center gap-2.5 overflow-hidden flex-1 min-w-0">
            {/* Foto de Perfil com Opção de Upload ao Passar o Mouse */}
            <div className="relative group/avatar size-8 rounded-lg bg-sidebar-accent flex items-center justify-center text-sidebar-foreground text-xs font-semibold shrink-0 overflow-hidden border border-sidebar-border">
              {currentAvatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={resolveFileUrl(currentAvatar)}
                  alt={user.username || 'Perfil'}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span>{user.username?.[0]?.toUpperCase() || 'U'}</span>
              )}

              <label
                className="absolute inset-0 bg-black/60 rounded-lg opacity-0 group-hover/avatar:opacity-100 flex flex-col items-center justify-center text-white text-[9px] font-semibold transition-opacity cursor-pointer"
                title="Alterar foto de perfil"
              >
                {isUploadingAvatar ? (
                  <TbLoader2 className="w-3.5 h-3.5 animate-spin text-white" />
                ) : (
                  <TbCamera className="w-3.5 h-3.5 text-white" />
                )}
                <span className="sr-only">Trocar Foto</span>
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

            <Link
              href={isCreatorOrAdmin ? '/admin/perfil' : '/client/perfil'}
              className="flex flex-col min-w-0 leading-tight"
              title="Acessar meu perfil"
            >
              <span className="text-[13px] font-medium text-sidebar-foreground truncate">
                {user.username}
              </span>
              <span className="text-[11px] text-muted-foreground truncate flex items-center gap-1">
                <span>
                  {user.role === 'creator'
                    ? 'Criador UGC'
                    : user.role === 'admin'
                      ? 'Administrador'
                      : 'Comprador'}
                </span>
                {user?.masterrole && (
                  <>
                    <span aria-hidden>·</span>
                    <span>Master</span>
                  </>
                )}
              </span>
            </Link>
          </div>

          <button
            type="button"
            onClick={logout}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-border/60 transition-colors cursor-pointer shrink-0"
            title="Encerrar sessão"
          >
            <TbLogout2 className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <Link
            href="/auth/login"
            className="flex items-center justify-center gap-2 w-full py-2 px-3 rounded-lg bg-sidebar-primary hover:bg-sidebar-primary/90 text-sidebar-primary-foreground text-[13px] font-medium transition-colors"
          >
            <TbLogin2 className="w-3.5 h-3.5" />
            <span>Entrar</span>
          </Link>
        </div>
      )}
    </FooterBase>
  );
}
