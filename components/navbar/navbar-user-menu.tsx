'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { TbUser, TbChevronDown, TbPackage, TbHeart, TbCrown, TbLogout2, TbMessage, TbHelpCircle, TbHeartHandshake } from 'react-icons/tb';
import { useAuth } from '@/context/auth-context';
import { resolveFileUrl } from '@/lib/api';
import { openJivoChat } from '@/lib/jivo';

export function NavbarUserMenu() {
  const { user, isAuthenticated, logout } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Fecha dropdown ao clicar fora
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const isCreatorOrAdmin = user?.role === 'creator' || user?.role === 'admin';
  const isMaster = Boolean(user?.masterrole || user?.role === 'admin');

  if (!isAuthenticated || !user) {
    return (
      <div className="flex items-center gap-1.5">
        <Link
          href="/auth/login"
          className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-[#141620] transition-colors"
        >
          Entrar
        </Link>
        <Link
          href="/auth/register"
          className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-md shadow-indigo-600/20"
        >
          Cadastre-se
        </Link>
      </div>
    );
  }

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-[#141620] transition-colors cursor-pointer"
        title={`Menu da conta: ${user.username}`}
      >
        <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-600 to-violet-600 text-white flex items-center justify-center font-bold text-xs overflow-hidden ring-2 ring-indigo-500/30 shrink-0">
          {user.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={resolveFileUrl(user.avatar_url)}
              alt={user.username}
              className="w-full h-full object-cover"
            />
          ) : (
            <span>{user.username?.[0]?.toUpperCase() || 'U'}</span>
          )}
        </div>
        <div className="hidden lg:flex flex-col text-left leading-tight">
          <span className="text-xs font-bold text-slate-900 dark:text-white truncate max-w-[90px]">
            {user.username}
          </span>
          <span className="text-[10px] text-slate-500 dark:text-zinc-400 font-semibold capitalize">
            {user.role === 'admin'
              ? 'Admin'
              : user.role === 'creator'
                ? 'Criador'
                : 'Comprador'}
          </span>
        </div>
        <TbChevronDown className="w-3 h-3 text-slate-400 hidden lg:block" />
      </button>

      {/* Menu Suspenso */}
      {isOpen && (
        <div className="absolute right-0 top-12 w-56 rounded-2xl bg-white dark:bg-[#12141c] border border-slate-200 dark:border-zinc-800 p-2 shadow-2xl z-50 animate-in fade-in slide-in-from-top-2 text-slate-800 dark:text-zinc-200">
          <div className="px-3 py-2 border-b border-slate-100 dark:border-zinc-800 mb-1">
            <span className="text-xs font-black text-slate-900 dark:text-white block truncate">
              {user.username}
            </span>
            <span className="text-[10px] text-slate-400 dark:text-zinc-500 truncate block">
              {user.email}
            </span>
          </div>

          <Link
            href={isCreatorOrAdmin ? '/admin/perfil' : '/client/perfil'}
            onClick={() => setIsOpen(false)}
            className="w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-zinc-800/70 transition-colors"
          >
            <TbUser className="w-4 h-4 text-indigo-500" />
            <span>Meu Perfil</span>
          </Link>

          <Link
            href="/client/pedidos"
            onClick={() => setIsOpen(false)}
            className="w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-zinc-800/70 transition-colors"
          >
            <TbPackage className="w-4 h-4 text-blue-500" />
            <span>Meus Pedidos</span>
          </Link>

          <Link
            href="/parcerias"
            onClick={() => setIsOpen(false)}
            className="w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-zinc-800/70 transition-colors"
          >
            <TbHeartHandshake className="w-4 h-4 text-indigo-500" />
            <span>Parcerias</span>
          </Link>

          {/* Central de Ajuda e Suporte via Jivo */}
          <Link
            href="/faq"
            onClick={() => setIsOpen(false)}
            className="w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-zinc-800/70 transition-colors"
          >
            <TbHelpCircle className="w-4 h-4 text-indigo-500" />
            <span>Central de Ajuda (FAQ)</span>
          </Link>

          <button
            type="button"
            onClick={() => {
              setIsOpen(false);
              openJivoChat();
            }}
            className="w-full px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 transition-colors cursor-pointer text-left"
          >
            <TbMessage className="w-4 h-4 text-emerald-500" />
            <span>Suporte via Chat (Jivo)</span>
          </button>


          {isMaster && (
            <Link
              href="/admin/hero"
              onClick={() => setIsOpen(false)}
              className="w-full px-3 py-2 rounded-xl text-xs font-bold text-amber-600 dark:text-amber-400 flex items-center gap-2 hover:bg-amber-50 dark:hover:bg-amber-950/40 transition-colors"
            >
              <TbCrown className="w-4 h-4" />
              <span>Editar Hero Page (Master)</span>
            </Link>
          )}

          <div className="pt-1 mt-1 border-t border-slate-100 dark:border-zinc-800">
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                logout();
              }}
              className="w-full px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center gap-2 transition-colors cursor-pointer text-left"
            >
              <TbLogout2 className="w-4 h-4" />
              <span>Encerrar Sessão</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
