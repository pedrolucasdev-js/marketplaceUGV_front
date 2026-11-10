'use client';

import React from 'react';
import Link from 'next/link';
import {
  ShoppingBag,
  Users,
  Bell,
  BellRing,
  CheckCheck,
  Check,
  LogOut,
  MessageSquare,
} from 'lucide-react';
import { Notification } from '@/lib/api';

interface DashboardHeaderProps {
  notifications: Notification[];
  unreadCount: number;
  isNotificationsOpen: boolean;
  setIsNotificationsOpen: React.Dispatch<React.SetStateAction<boolean>>;
  onMarkAsRead: (id: number) => void;
  onMarkAllAsRead: () => void;
  onLogout: () => void;
}

export function DashboardHeader({
  notifications,
  unreadCount,
  isNotificationsOpen,
  setIsNotificationsOpen,
  onMarkAsRead,
  onMarkAllAsRead,
  onLogout,
}: DashboardHeaderProps) {
  return (
    <header className="border-b border-slate-200 bg-white/90 backdrop-blur-md sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div>
            <span className="font-extrabold text-slate-900 tracking-tight text-base sm:text-lg block">
              Painel do Vendedor UGC
            </span>
            <span className="text-[11px] text-indigo-600 font-bold uppercase tracking-wider block -mt-1">
              Vendas, Faturamento & Gráficos
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3">
          <Link
            href="/client/home"
            className="text-xs font-semibold text-slate-700 hover:text-indigo-600 flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 transition-colors shadow-xs"
          >
            <ShoppingBag className="w-3.5 h-3.5 text-indigo-600" />
            <span className="hidden sm:inline">Ver Vitrine do Mercado</span>
          </Link>

          <Link
            href="/admin/conversas"
            className="text-xs font-semibold text-emerald-800 hover:text-emerald-900 flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 transition-colors shadow-xs"
          >
            <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
            <span className="hidden sm:inline">Conversas & Pedidos</span>
          </Link>

          {/* Sino de Notificações com Popover */}
          <div className="relative">
            <button
              onClick={() => setIsNotificationsOpen((prev) => !prev)}
              className={`relative p-2 rounded-xl border transition-all cursor-pointer ${unreadCount > 0
                  ? 'bg-amber-50 border-amber-300 text-amber-700 hover:bg-amber-100'
                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              title="Notificações de Vendas"
            >
              {unreadCount > 0 ? (
                <BellRing className="w-4 h-4 text-amber-600 animate-bounce" />
              ) : (
                <Bell className="w-4 h-4" />
              )}

              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 px-1.5 py-0.5 rounded-full bg-red-600 text-white font-black text-[9px] shadow-sm animate-pulse leading-none">
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Popover de Notificações */}
            {isNotificationsOpen && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white border border-slate-200 shadow-2xl p-4 z-50 animate-in fade-in zoom-in-95 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xs text-slate-900">Notificações de Vendas</span>
                    {unreadCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                        {unreadCount} nova(s)
                      </span>
                    )}
                  </div>
                  {unreadCount > 0 && (
                    <button
                      onClick={onMarkAllAsRead}
                      className="text-[11px] text-slate-500 hover:text-indigo-600 flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <CheckCheck className="w-3.5 h-3.5" />
                      <span>Marcar todas lidas</span>
                    </button>
                  )}
                </div>

                <div className="max-h-80 overflow-y-auto space-y-2 pr-1 divide-y divide-slate-100">
                  {notifications.length === 0 ? (
                    <div className="py-8 text-center text-slate-500 text-xs space-y-1">
                      <Bell className="w-6 h-6 mx-auto opacity-40 mb-1" />
                      <p className="font-medium">Nenhuma notificação ainda.</p>
                      <p className="text-[11px] text-slate-400">
                        Quando um comprador adquirir seu item, você receberá a notificação aqui em tempo real.
                      </p>
                    </div>
                  ) : (
                    notifications.map((notif) => (
                      <div
                        key={notif.notification_id}
                        className={`pt-2.5 pb-2 flex items-start justify-between gap-3 text-xs transition-colors rounded-xl px-2.5 ${notif.is_read
                            ? 'opacity-80 bg-transparent'
                            : 'bg-indigo-50/70 border border-indigo-200'
                          }`}
                      >
                        <div className="space-y-1 min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            {!notif.is_read && (
                              <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0 animate-ping" />
                            )}
                            <span className="font-bold text-slate-900 truncate block">
                              {notif.title}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-600 leading-snug">
                            {notif.message}
                          </p>
                          <span className="text-[10px] text-slate-400 block">
                            {new Date(notif.created_at).toLocaleDateString('pt-BR')} às{' '}
                            {new Date(notif.created_at).toLocaleTimeString('pt-BR', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>

                        {!notif.is_read && (
                          <button
                            onClick={() => onMarkAsRead(notif.notification_id)}
                            className="p-1 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-slate-100 cursor-pointer shrink-0"
                            title="Marcar como lida"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          <button
            onClick={onLogout}
            className="p-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
            title="Encerrar Sessão"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
}

