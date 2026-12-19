'use client';

import React, { useEffect, useCallback, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { TbTrash, TbAlertTriangle, TbX, TbLoader2, TbShieldExclamation } from 'react-icons/tb';

export interface ConfirmDeleteModalProps {
  /** Se o modal está aberto */
  isOpen: boolean;
  /** Callback acionado ao fechar ou cancelar */
  onClose: () => void;
  /** Callback acionado ao confirmar a exclusão (pode ser assíncrono) */
  onConfirm: () => Promise<void> | void;
  /** Título principal do modal (Padrão: "Confirmar Exclusão") */
  title?: string;
  /** Descrição explicativa da exclusão */
  description?: string;
  /** Nome ou título do item que está sendo excluído para destaque visual */
  itemName?: string;
  /** Tipo do item (ex: "Produto", "Categoria", "Banner", "Item") */
  itemType?: string;
  /** Detalhes adicionais opcionais (ex: código ID, preço, aviso extra) */
  itemDetails?: React.ReactNode;
  /** Texto do botão de confirmação (Padrão: "Sim, Excluir") */
  confirmText?: string;
  /** Texto do botão de cancelamento (Padrão: "Cancelar") */
  cancelText?: string;
  /** Estado de carregamento da exclusão */
  isLoading?: boolean;
  /** Variante de risco: 'danger' (vermelho padrão) ou 'warning' (âmbar/alerta) */
  variant?: 'danger' | 'warning';
}

/**
 * Componente Universal de Pop-up Modal de Confirmação de Exclusão (Delete)
 * Design moderno com glassmorphism, suporte a Dark/Light mode, animações Framer Motion,
 * feedback de loading e acessibilidade (ESC / clique externo).
 */
export function ConfirmDeleteModal({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirmar Exclusão',
  description = 'Tem certeza que deseja prosseguir com a exclusão? Esta ação não poderá ser revertida.',
  itemName,
  itemType,
  itemDetails,
  confirmText = 'Sim, Excluir',
  cancelText = 'Cancelar',
  isLoading = false,
  variant = 'danger',
}: ConfirmDeleteModalProps) {
  // Atalho do teclado: Fecha no ESC e previne ação durante loading
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isLoading) {
        onClose();
      }
    },
    [isLoading, onClose]
  );

  useEffect(() => {
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [isOpen, handleKeyDown]);

  const isWarning = variant === 'warning';

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-delete-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
        >
          {/* Backdrop Blur com Fade suave */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => {
              if (!isLoading) onClose();
            }}
            className="fixed inset-0 bg-slate-950/60 dark:bg-black/75 backdrop-blur-md cursor-pointer"
          />

          {/* Card do Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={{ type: 'spring', duration: 0.35, bounce: 0.15 }}
            className={`relative w-full max-w-md rounded-3xl border shadow-2xl overflow-hidden z-10 transition-colors ${isWarning
              ? 'bg-white dark:bg-[#14151a] border-amber-500/20 dark:border-amber-500/30'
              : 'bg-white dark:bg-[#14151a] border-rose-500/20 dark:border-rose-500/30'
              }`}
          >
            {/* Brilho de Fundo Sutil (Glow) */}
            <div
              className={`absolute -top-12 -right-12 w-48 h-48 rounded-full blur-3xl pointer-events-none opacity-20 ${isWarning ? 'bg-amber-500' : 'bg-rose-500'
                }`}
            />
            <div
              className={`absolute -bottom-12 -left-12 w-48 h-48 rounded-full blur-3xl pointer-events-none opacity-15 ${isWarning ? 'bg-amber-600' : 'bg-red-600'
                }`}
            />

            {/* Topo / Botão Fechar */}
            <div className="pt-6 px-6 pb-2 flex items-start justify-between relative">
              {/* Ícone com Ring Pulsante */}
              <div className="relative">
                <div
                  className={`w-13 h-13 rounded-2xl flex items-center justify-center border shadow-inner ${isWarning
                    ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-800/60'
                    : 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800/60'
                    }`}
                >
                  {isWarning ? (
                    <TbAlertTriangle className="w-6 h-6 animate-pulse" />
                  ) : (
                    <TbTrash className="w-6 h-6" />
                  )}
                </div>
              </div>

              {/* Botão de Fechar */}
              <button
                type="button"
                onClick={onClose}
                disabled={isLoading}
                aria-label="Fechar pop-up"
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:text-zinc-500 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800/70 transition-colors disabled:opacity-40 cursor-pointer"
              >
                <TbX className="w-5 h-5" />
              </button>
            </div>

            {/* Conteúdo Principal */}
            <div className="px-6 pt-3 pb-6 space-y-4 relative">
              <div>
                <h3
                  id="confirm-delete-title"
                  className="text-lg font-bold text-slate-900 dark:text-white tracking-tight"
                >
                  {title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-400 mt-1.5 leading-relaxed">
                  {description}
                </p>
              </div>

              {/* Card de Destaque do Item que será Excluído */}
              {itemName && (
                <div
                  className={`p-3.5 rounded-2xl border flex items-center gap-3.5 ${isWarning
                    ? 'dark:bg-amber-950/20 border-amber-200/80 dark:border-amber-900/50 text-amber-950 dark:text-amber-200'
                    : 'dark:bg-rose-950/20 border-rose-200/80 dark:border-rose-900/50 text-rose-950 dark:text-rose-200'
                    }`}
                >
                  <div className="min-w-0 flex-1">
                    {itemType && (
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 block mb-0.5">
                        {itemType}
                      </span>
                    )}
                    <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {itemName}
                    </p>
                    {itemDetails && (
                      <div className="mt-1 text-xs text-slate-600 dark:text-zinc-400">
                        {itemDetails}
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-zinc-500 pt-1">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />
                <span>Esta operação é permanente e não poderá ser desfeita.</span>
              </div>
            </div>

            <div className="p-4 sm:px-6 bg-slate-50/80 dark:bg-[#101115] border-t border-slate-100 dark:border-zinc-800/80 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                disabled={isLoading}
                className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800/90 text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-700 text-xs sm:text-sm font-semibold transition-all disabled:opacity-40 cursor-pointer shadow-xs active:scale-98"
              >
                {cancelText}
              </button>

              <button
                type="button"
                onClick={async () => {
                  if (isLoading) return;
                  await onConfirm();
                }}
                disabled={isLoading}
                className={`px-5 py-2.5 rounded-xl text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all shadow-md active:scale-98 disabled:opacity-50 cursor-pointer ${isWarning
                  ? 'bg-amber-600 hover:bg-amber-700 shadow-amber-600/20'
                  : 'bg-rose-600 hover:bg-rose-700 shadow-rose-600/25'
                  }`}
              >
                {isLoading ? (
                  <>
                    <TbLoader2 className="w-4 h-4 animate-spin" />
                    <span>Excluindo...</span>
                  </>
                ) : (
                  <>
                    <TbTrash className="w-4 h-4" />
                    <span>{confirmText}</span>
                  </>
                )}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

/**
 * Hook universal auxiliar para invocar a confirmação de exclusão com facilidade
 * sem precisar controlar múltiplos estados manualmente.
 */
export function useConfirmDelete() {
  const [config, setConfig] = useState<{
    isOpen: boolean;
    title?: string;
    description?: string;
    itemName?: string;
    itemType?: string;
    itemDetails?: React.ReactNode;
    confirmText?: string;
    cancelText?: string;
    variant?: 'danger' | 'warning';
    onConfirm?: () => Promise<void> | void;
  }>({
    isOpen: false,
  });

  const [isLoading, setIsLoading] = useState(false);

  const confirmDelete = useCallback(
    (options: {
      title?: string;
      description?: string;
      itemName?: string;
      itemType?: string;
      itemDetails?: React.ReactNode;
      confirmText?: string;
      cancelText?: string;
      variant?: 'danger' | 'warning';
      onConfirm: () => Promise<void> | void;
    }) => {
      setConfig({
        isOpen: true,
        ...options,
      });
    },
    []
  );

  const close = useCallback(() => {
    if (!isLoading) {
      setConfig((prev) => ({ ...prev, isOpen: false }));
    }
  }, [isLoading]);

  const handleConfirm = useCallback(async () => {
    if (!config.onConfirm) return;
    try {
      setIsLoading(true);
      await config.onConfirm();
      setConfig((prev) => ({ ...prev, isOpen: false }));
    } finally {
      setIsLoading(false);
    }
  }, [config]);

  const ConfirmDeleteDialog = useCallback(
    () => (
      <ConfirmDeleteModal
        isOpen={config.isOpen}
        onClose={close}
        onConfirm={handleConfirm}
        isLoading={isLoading}
        title={config.title}
        description={config.description}
        itemName={config.itemName}
        itemType={config.itemType}
        itemDetails={config.itemDetails}
        confirmText={config.confirmText}
        cancelText={config.cancelText}
        variant={config.variant}
      />
    ),
    [config, close, handleConfirm, isLoading]
  );

  return {
    confirmDelete,
    close,
    isLoading,
    ConfirmDeleteDialog,
  };
}
