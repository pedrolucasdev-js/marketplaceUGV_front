'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { LogOut, LogIn, Loader2, Camera } from 'lucide-react';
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
    <FooterBase className="p-3 border-t border-slate-200 mt-auto bg-white">
      {isAuthenticated && user ? (
        <div className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border border-slate-200 gap-2">
          <div className="flex items-center gap-2.5 overflow-hidden flex-1 min-w-0">
            {/* Foto de Perfil com Opção de Upload ao Passar o Mouse */}
            <div className="relative group/avatar w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-600 flex items-center justify-center text-white text-xs font-bold shrink-0 shadow-xs overflow-hidden ring-1 ring-slate-200">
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
                className="absolute inset-0 bg-black/60 rounded-xl opacity-0 group-hover/avatar:opacity-100 flex flex-col items-center justify-center text-white text-[9px] font-semibold transition-opacity cursor-pointer"
                title="Alterar foto de perfil"
              >
                {isUploadingAvatar ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                ) : (
                  <Camera className="w-3.5 h-3.5 text-white" />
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
              className="flex flex-col min-w-0 group/info hover:opacity-85 transition-opacity"
              title="Acessar meu perfil"
            >
              <span className="text-xs font-bold text-slate-800 truncate group-hover/info:text-indigo-600 transition-colors">
                {user.username}
              </span>
              <span className="text-[10px] text-slate-500 truncate capitalize font-medium flex items-center gap-1.5">
                {user?.masterrole && (
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-extrabold bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-xs">
                    MASTER
                  </span>
                )}
                <span>
                  {user.role === 'creator'
                    ? 'Criador UGC'
                    : user.role === 'admin'
                      ? 'Administrador'
                      : 'Comprador'}
                </span>
              </span>
            </Link>
          </div>

          <button
            type="button"
            onClick={logout}
            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer shrink-0"
            title="Encerrar sessão"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <Link
            href="/auth/login"
            className="flex items-center justify-center gap-2 w-full py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-all shadow-xs"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Entrar</span>
          </Link>
        </div>
      )}
    </FooterBase>
  );
}
