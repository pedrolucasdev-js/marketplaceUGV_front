'use client';

import { useMemo, useState } from 'react';
import { TbChevronLeft, TbChevronRight, TbChevronsLeft, TbChevronsRight } from 'react-icons/tb';
import { cn } from '@/lib/utils';

/* -------------------------------------------------------------------------- */
/*  Hook                                                                      */
/* -------------------------------------------------------------------------- */

interface UsePaginationOptions {
  /** Itens por página iniciais. Padrão: 10. */
  pageSize?: number;
  /**
   * Quando este valor muda (ex.: texto da busca, filtro), volta para a página 1.
   * Aceita qualquer valor serializável: string, número ou array.
   */
  resetKey?: unknown;
}

/**
 * Paginação no cliente para listas já carregadas.
 *
 * @example
 * const pagination = usePagination(produtos, { pageSize: 10, resetKey: busca });
 * pagination.items.map(...)
 * <Pagination {...pagination.props} itemLabel="produtos" />
 */
export function usePagination<T>(list: readonly T[], { pageSize: initialSize = 10, resetKey }: UsePaginationOptions = {}) {
  const key = JSON.stringify(resetKey ?? null);
  const [state, setState] = useState({ key, page: 1, pageSize: initialSize });

  // Filtro mudou: volta para a primeira página sem precisar de efeito.
  const current = state.key === key ? state : { ...state, key, page: 1 };
  if (current !== state) setState(current);

  const total = list.length;
  const totalPages = Math.max(1, Math.ceil(total / current.pageSize));
  const page = Math.min(current.page, totalPages);
  const start = (page - 1) * current.pageSize;

  const items = useMemo(() => list.slice(start, start + current.pageSize), [list, start, current.pageSize]);

  const setPage = (next: number) =>
    setState((s) => ({ ...s, key, page: Math.min(Math.max(1, next), totalPages) }));
  const setPageSize = (size: number) => setState((s) => ({ ...s, key, pageSize: size, page: 1 }));

  return {
    items,
    page,
    pageSize: current.pageSize,
    total,
    totalPages,
    setPage,
    setPageSize,
    /** Props prontas para o componente <Pagination />. */
    props: { page, pageSize: current.pageSize, total, onPageChange: setPage, onPageSizeChange: setPageSize },
  };
}

/* -------------------------------------------------------------------------- */
/*  Componente                                                                */
/* -------------------------------------------------------------------------- */

export interface PaginationProps {
  /** Página atual (começa em 1). */
  page: number;
  /** Itens por página. */
  pageSize: number;
  /** Total de itens da lista (todas as páginas). */
  total: number;
  onPageChange: (page: number) => void;
  /** Se informado, mostra o seletor "por página". */
  onPageSizeChange?: (size: number) => void;
  pageSizeOptions?: number[];
  /** Nome dos itens no resumo, no plural. Ex.: "categorias". */
  itemLabel?: string;
  /** Esconde o componente quando tudo cabe em uma página e não há seletor. Padrão: true. */
  hideWhenSinglePage?: boolean;
  className?: string;
}

/** Números de página com reticências: 1 … 4 5 6 … 12 */
function pageRange(page: number, totalPages: number): (number | 'gap')[] {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
  const pages = new Set([1, totalPages, page - 1, page, page + 1]);
  if (page <= 3) [2, 3, 4].forEach((p) => pages.add(p));
  if (page >= totalPages - 2) [totalPages - 3, totalPages - 2, totalPages - 1].forEach((p) => pages.add(p));
  const sorted = [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);
  const result: (number | 'gap')[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) result.push('gap');
    result.push(p);
  });
  return result;
}

// Cores derivadas de currentColor: o componente se adapta ao fundo claro ou escuro de onde for usado.
const navButton =
  'inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border border-current/15 opacity-80 transition hover:bg-current/5 hover:opacity-100 disabled:pointer-events-none disabled:opacity-30';

export function Pagination({
  page,
  pageSize,
  total,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 20, 50],
  itemLabel = 'itens',
  hideWhenSinglePage = true,
  className,
}: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  if (total === 0 || (hideWhenSinglePage && totalPages === 1 && total <= Math.min(...pageSizeOptions))) return null;

  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  const fmt = (n: number) => n.toLocaleString('pt-BR');

  return (
    <nav
      aria-label="Paginação"
      className={cn('flex flex-col gap-3 text-[13px] sm:flex-row sm:items-center sm:justify-between', className)}
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <p aria-live="polite">
          <span className="opacity-70">Mostrando</span> <span className="font-semibold tabular-nums">{fmt(from)}–{fmt(to)}</span> <span className="opacity-70">de</span>{' '}
          <span className="font-semibold tabular-nums">{fmt(total)}</span> <span className="opacity-70">{itemLabel}</span>
        </p>
        {onPageSizeChange && (
          <label className="flex items-center gap-2">
            <span className="opacity-70">Por página</span>
            <select
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className="h-8 cursor-pointer rounded-lg border border-current/15 bg-transparent px-2 text-[13px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 [&>option]:text-black"
            >
              {pageSizeOptions.map((size) => (
                <option key={size} value={size}>{size}</option>
              ))}
            </select>
          </label>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => onPageChange(1)} disabled={page === 1} aria-label="Primeira página" className={cn(navButton, 'hidden sm:inline-flex')}>
            <TbChevronsLeft aria-hidden="true" className="size-4" />
          </button>
          <button type="button" onClick={() => onPageChange(page - 1)} disabled={page === 1} aria-label="Página anterior" className={navButton}>
            <TbChevronLeft aria-hidden="true" className="size-4" />
          </button>

          {/* Números no desktop; "x de y" no celular */}
          <span className="px-2 tabular-nums opacity-70 sm:hidden">
            {page} de {totalPages}
          </span>
          <div className="hidden items-center gap-1 sm:flex">
            {pageRange(page, totalPages).map((item, index) =>
              item === 'gap' ? (
                <span key={`gap-${index}`} aria-hidden="true" className="w-6 text-center opacity-50">…</span>
              ) : (
                <button
                  key={item}
                  type="button"
                  onClick={() => onPageChange(item)}
                  aria-current={item === page ? 'page' : undefined}
                  aria-label={`Página ${item}`}
                  className={cn(
                    'inline-flex h-8 min-w-8 cursor-pointer items-center justify-center rounded-lg px-2 tabular-nums transition-colors',
                    item === page
                      ? 'bg-primary font-medium text-primary-foreground'
                      : 'opacity-70 hover:bg-current/5 hover:opacity-100',
                  )}
                >
                  {item}
                </button>
              ),
            )}
          </div>

          <button type="button" onClick={() => onPageChange(page + 1)} disabled={page === totalPages} aria-label="Próxima página" className={navButton}>
            <TbChevronRight aria-hidden="true" className="size-4" />
          </button>
          <button type="button" onClick={() => onPageChange(totalPages)} disabled={page === totalPages} aria-label="Última página" className={cn(navButton, 'hidden sm:inline-flex')}>
            <TbChevronsRight aria-hidden="true" className="size-4" />
          </button>
        </div>
      )}
    </nav>
  );
}
