'use client';

import React from 'react';
import Link from 'next/link';
import { TbShoppingBag, TbUsers, TbBell, TbBellRinging, TbChecks, TbCheck, TbLogout2, TbMessage } from 'react-icons/tb';
import { Notification } from '@/lib/api';
import { DashboardWalletBalance } from './dashboard-wallet-balance';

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
    <header className="flex flex-wrap items-end justify-between gap-3 border-b border-border pb-5">
      <div>
        <p className="text-xs text-muted-foreground">Administração</p>
        <h1 className="mt-0.5 text-2xl font-semibold tracking-tight text-foreground">Painel do vendedor</h1>
        <p className="mt-1 max-w-xl text-sm text-muted-foreground">Vendas, faturamento e desempenho dos seus produtos.</p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <DashboardWalletBalance />
          <Link
            href="/client/home"
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-[13px] font-medium text-foreground shadow-xs transition-colors hover:bg-muted"
          >
            <TbShoppingBag aria-hidden="true" className="size-3.5" />
            <span className="hidden sm:inline">Ver vitrine</span>
          </Link>

          <Link
            href="/admin/conversas"
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-[13px] font-medium text-foreground shadow-xs transition-colors hover:bg-muted"
          >
            <TbMessage aria-hidden="true" className="size-3.5" />
            <span className="hidden sm:inline">Conversas e pedidos</span>
          </Link>

          {/* Sino de Notificações com Popover */}
          <div className="relative">
            <button
              onClick={() => setIsNotificationsOpen((prev) => !prev)}
              className={`relative inline-flex size-8 items-center justify-center rounded-lg border shadow-xs transition-colors cursor-pointer ${unreadCount > 0
                  ? 'bg-amber-50 border-amber-300 text-amber-700 hover:bg-amber-100'
                  : 'bg-muted/50 border-border text-muted-foreground hover:text-foreground hover:bg-muted'
                }`}
              title="Notificações de Vendas"
            >
              {unreadCount > 0 ? (
                <TbBellRinging className="w-4 h-4 text-amber-600 animate-bounce" />
              ) : (
                <TbBell className="w-4 h-4" />
              )}

              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 px-1.5 py-0.5 rounded-full bg-red-600 text-white font-semibold text-[9px] shadow-xs animate-pulse leading-none">
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Popover de Notificações */}
            {isNotificationsOpen && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl bg-white border border-border shadow-2xl p-4 z-50 animate-in fade-in zoom-in-95 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-border">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-xs text-foreground">Notificações de Vendas</span>
                    {unreadCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-semibold">
                        {unreadCount} nova(s)
                      </span>
                    )}
                  </div>
                  {unreadCount > 0 && (
                    <button
                      onClick={onMarkAllAsRead}
                      className="text-[11px] text-muted-foreground hover:text-indigo-600 flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <TbChecks className="w-3.5 h-3.5" />
                      <span>Marcar todas lidas</span>
                    </button>
                  )}
                </div>

                <div className="max-h-80 overflow-y-auto space-y-2 pr-1 divide-y divide-slate-100">
                  {notifications.length === 0 ? (
                    <div className="py-8 text-center text-muted-foreground text-xs space-y-1">
                      <TbBell className="w-6 h-6 mx-auto opacity-40 mb-1" />
                      <p className="font-medium">Nenhuma notificação ainda.</p>
                      <p className="text-[11px] text-muted-foreground">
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
                            <span className="font-semibold text-foreground truncate block">
                              {notif.title}
                            </span>
                          </div>
                          <p className="text-[11px] text-muted-foreground leading-snug">
                            {notif.message}
                          </p>
                          <span className="text-[10px] text-muted-foreground block">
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
                            className="p-1 rounded-lg text-muted-foreground hover:text-emerald-600 hover:bg-muted cursor-pointer shrink-0"
                            title="Marcar como lida"
                          >
                            <TbCheck className="w-3.5 h-3.5" />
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
            className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground shadow-xs transition-colors hover:bg-red-50 hover:text-red-600 cursor-pointer"
            title="Encerrar Sessão"
          >
            <TbLogout2 className="w-4 h-4" />
          </button>
      </div>
    </header>
  );
}

