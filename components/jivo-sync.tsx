'use client';

import React, { useEffect, useState, useMemo } from 'react';
import { usePathname } from 'next/navigation';
import { TbClock, TbMessage, TbX, TbArrowRight } from 'react-icons/tb';
import { useAuth } from '@/context/auth-context';
import {
  syncJivoUserInfo,
  setupJivoInactivityManager,
  openJivoChat,
  hideJivoWidgetBar,
  showJivoWidgetBar,
  isJivoWidgetBarHidden,
  isPageAllowedForJivo,
  isUserManuallyOpenedChat,
} from '@/lib/jivo';

export function JivoSync() {
  const pathname = usePathname();
  const { user, isAuthenticated } = useAuth();

  const [showTimeoutToast, setShowTimeoutToast] = useState(false);
  const [isBarHidden, setIsBarHidden] = useState(true);
  const [isChatWindowOpen, setIsChatWindowOpen] = useState(false);

  // Verifica se a rota atual autoriza a exibição do widget flutuante do JivoChat
  const isAllowedRoute = useMemo(() => {
    return isPageAllowedForJivo(pathname);
  }, [pathname]);

  // 1. Controle de Visibilidade por Rota (Garante que só apareça em lugares específicos)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (isAllowedRoute) {
      // Em páginas de suporte/FAQ, exibe a barra do Jivo
      showJivoWidgetBar();
      setIsBarHidden(false);
    } else {
      // Fora de páginas de suporte, só mantém aberto se o usuário tiver clicado manualmente para abrir
      if (!isUserManuallyOpenedChat() && !isChatWindowOpen) {
        hideJivoWidgetBar();
        setIsBarHidden(true);
      }
    }
  }, [pathname, isAllowedRoute, isChatWindowOpen]);

  // 2. Sincronização dos dados do usuário logado no chat (100% em Português)
  useEffect(() => {
    let attempts = 0;
    const interval = setInterval(() => {
      attempts++;
      if (typeof window !== 'undefined' && window.jivo_api) {
        syncJivoUserInfo({
          name: isAuthenticated && user ? user.username : 'Visitante',
          email: isAuthenticated && user?.email ? user.email : '',
          userId: user?.user_id,
          role: user?.role,
        });
        clearInterval(interval);
      } else if (attempts >= 20) {
        clearInterval(interval);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [isAuthenticated, user, pathname]);

  // 3. Monitoramento de Inatividade (10 minutos sem mensagens)
  useEffect(() => {
    const cleanup = setupJivoInactivityManager(() => {
      setShowTimeoutToast(true);
      setIsBarHidden(true);
    });

    return () => {
      cleanup();
    };
  }, []);

  // 4. Monitora visibilidade da barra e estado da janela do chat
  useEffect(() => {
    if (typeof window === 'undefined') return;

    setIsBarHidden(isJivoWidgetBarHidden());

    const handleBarVisibility = (e: Event) => {
      const detail = (e as CustomEvent<{ visible: boolean }>).detail;
      if (detail && typeof detail.visible === 'boolean') {
        setIsBarHidden(!detail.visible);
      }
    };

    window.addEventListener('jivo:bar_visibility', handleBarVisibility);

    const prevOnOpen = window.jivo_onOpen;
    const prevOnClose = window.jivo_onClose;
    const prevOnChangeState = window.jivo_onChangeState;

    window.jivo_onOpen = () => {
      setIsChatWindowOpen(true);
      if (typeof prevOnOpen === 'function') prevOnOpen();
    };

    window.jivo_onClose = () => {
      setIsChatWindowOpen(false);
      // Se fechou e não está numa página de suporte, oculta se ainda não estiver oculta
      if (!isPageAllowedForJivo(window.location.pathname) && !isJivoWidgetBarHidden()) {
        hideJivoWidgetBar();
        setIsBarHidden(true);
      }
      if (typeof prevOnClose === 'function') prevOnClose();
    };

    window.jivo_onChangeState = (state: string) => {
      if (state === 'chat') {
        setIsChatWindowOpen(true);
      } else if (state === 'label' || state === 'chat/min') {
        setIsChatWindowOpen(false);
        if (!isPageAllowedForJivo(window.location.pathname) && !isJivoWidgetBarHidden()) {
          hideJivoWidgetBar();
          setIsBarHidden(true);
        }
      }
      if (typeof prevOnChangeState === 'function') prevOnChangeState(state);
    };

    return () => {
      window.removeEventListener('jivo:bar_visibility', handleBarVisibility);
    };
  }, []);

  // 5. Auto-ocultar toast de inatividade após 15 segundos
  useEffect(() => {
    if (!showTimeoutToast) return;

    const timer = setTimeout(() => {
      setShowTimeoutToast(false);
    }, 15000);

    return () => clearTimeout(timer);
  }, [showTimeoutToast]);

  const handleReopen = () => {
    setShowTimeoutToast(false);
    showJivoWidgetBar();
    openJivoChat();
  };

  const handleCloseBar = () => {
    hideJivoWidgetBar();
    setIsBarHidden(true);
  };

  // Se a rota NÃO for uma rota de suporte autorizada e a janela não estiver aberta pelo usuário,
  // NÃO renderiza nenhum botão flutuante para manter a interface 100% limpa!
  if (!isAllowedRoute && !isChatWindowOpen) {
    return null;
  }

  return (
    <>
      {/* Botão de Fechar Barra Inferior do Chat (visível apenas nas páginas autorizadas quando a barra estiver ativa) */}
      {isAllowedRoute && !isBarHidden && !isChatWindowOpen && (
        <div className="fixed bottom-[44px] right-3 sm:right-6 z-40 animate-in fade-in duration-200">
          <button
            type="button"
            onClick={handleCloseBar}
            className="group flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-900/95 dark:bg-[#12141c]/95 hover:bg-slate-800 dark:hover:bg-zinc-800 text-slate-300 hover:text-white border border-slate-700/80 dark:border-zinc-700/80 shadow-lg backdrop-blur-md text-[11px] font-medium transition-all cursor-pointer"
            title="Fechar / ocultar a barra de chat inferior"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[11px]">Chat de Atendimento</span>
            <span className="flex items-center text-slate-400 group-hover:text-rose-400 ml-1 transition-colors">
              <TbX className="w-3 h-3" />
            </span>
          </button>
        </div>
      )}

      {/* Botão Flutuante Compacto para Reabrir Chat (visível apenas nas páginas autorizadas se a barra foi ocultada) */}
      {isAllowedRoute && isBarHidden && (
        <div className="fixed bottom-4 right-4 sm:right-6 z-40 animate-in fade-in slide-in-from-bottom-2 duration-300">
          <button
            type="button"
            onClick={handleReopen}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white shadow-xl shadow-indigo-600/30 border border-indigo-400/30 transition-all hover:scale-105 active:scale-95 cursor-pointer text-xs font-semibold group"
            title="Abrir chat de atendimento"
          >
            <TbMessage className="w-4 h-4 transition-transform group-hover:rotate-6" />
            <span className="hidden sm:inline">Suporte / Chat</span>
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          </button>
        </div>
      )}

      {/* Toast Informativo quando a Inatividade de 10 minutos é atingida */}
      {showTimeoutToast && (
        <div className="fixed bottom-20 right-4 sm:right-6 z-50 max-w-sm w-full animate-in slide-in-from-bottom-5 fade-in duration-300">
          <div className="rounded-2xl p-4 bg-slate-900/95 dark:bg-[#12141c]/95 border border-slate-700/80 dark:border-zinc-800 backdrop-blur-md shadow-2xl text-white space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-500/30 text-amber-400 flex items-center justify-center shrink-0">
                  <TbClock className="w-4 h-4 animate-pulse" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white tracking-wide">
                    Atendimento Encerrado
                  </h4>
                  <span className="text-[10px] text-amber-400 font-semibold block">
                    10 minutos sem mensagens
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowTimeoutToast(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                title="Fechar aviso"
              >
                <TbX className="w-3.5 h-3.5" />
              </button>
            </div>

            <p className="text-[11px] text-slate-300 dark:text-zinc-400 leading-relaxed">
              A conversa e a barra do chat foram fechadas automaticamente porque nem o cliente nem o atendente enviaram novas mensagens nos últimos 10 minutos.
            </p>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={handleReopen}
                className="flex-1 py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
              >
                <TbMessage className="w-3.5 h-3.5" />
                <span>Iniciar Novo Atendimento</span>
                <TbArrowRight className="w-3 h-3 ml-auto opacity-70" />
              </button>

              <button
                type="button"
                onClick={() => setShowTimeoutToast(false)}
                className="py-2 px-3 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 text-xs font-medium transition-colors cursor-pointer"
              >
                Dispensar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
