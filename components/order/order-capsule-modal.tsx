'use client';

import React, { useState } from 'react';
import {
  X,
  Download,
  FolderArchive,
  Folder,
  FolderOpen,
  FolderDown,
  FileCode2,
  Check,
  ShieldCheck,
  ShieldAlert,
  Lock,
  Package,
  AlertTriangle,
  Loader2,
  Ban,
  ExternalLink,
} from 'lucide-react';
import {
  Order,
  OrderItem,
  resolveFileUrl,
  getDownload3DUrl,
  markOrderDownloaded,
} from '@/lib/api';
import { formatBRL } from '@/lib/currency';
import { ProductPlaceholder } from '@/components/product/product-icons';

export interface OrderFilesModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: Order | null;
  selectedItem?: OrderItem | null;
  onOrderUpdated: (updatedOrder: Order) => void;
  onShowToast: (message: string) => void;
}

interface FileEntry {
  url: string;
  filename: string;
  format?: string;
  filesize?: number;
}

/**
 * Modal simples, organizado e normal para visualizar e baixar arquivos digitais de um pedido.
 */
export function OrderFilesModal({
  isOpen,
  onClose,
  order,
  onOrderUpdated,
  onShowToast,
}: OrderFilesModalProps) {
  const [downloadConfirmTarget, setDownloadConfirmTarget] = useState<{
    productId: number;
    productTitle: string;
    item?: OrderItem;
    fileIndex?: number;
    filename?: string;
    isPackage?: boolean;
  } | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);

  if (!isOpen || !order) return null;

  const items = order.items || [];
  const isRefunded = order.status === 'refunded';
  const orderDownloaded = Boolean(order.downloaded_at || items.some((it) => it.downloaded_at));

  // Extrai lista de arquivos de um produto
  const getProductFiles = (item: OrderItem): FileEntry[] => {
    const p = item.product;
    if (!p) return [];

    let files: FileEntry[] = [];
    if (p.model_3d_files) {
      if (typeof p.model_3d_files === 'string') {
        try {
          const parsed = JSON.parse(p.model_3d_files);
          if (Array.isArray(parsed)) files = parsed;
        } catch {}
      } else if (Array.isArray(p.model_3d_files)) {
        files = p.model_3d_files as FileEntry[];
      }
    }

    if (files.length === 0 && p.model_3d_url) {
      files.push({
        url: p.model_3d_url,
        filename:
          p.model_3d_filename ||
          `${p.title.replace(/[^a-zA-Z0-9_-]/g, '_')}.${p.model_3d_format || 'glb'}`,
        format: p.model_3d_format || 'glb',
        filesize: p.model_3d_filesize ?? undefined,
      });
    }

    return files;
  };

  // Clique em baixar: se ainda não baixou, pede confirmação de renúncia ao reembolso
  const handleInitiateDownload = (
    item: OrderItem,
    opts?: { fileIndex?: number; filename?: string; isPackage?: boolean }
  ) => {
    if (isRefunded) {
      onShowToast('Não é possível baixar arquivos de um pedido reembolsado.');
      return;
    }

    const itemDownloaded = Boolean(item.downloaded_at || order.downloaded_at);
    const productId = item.product_id || item.product?.item_id || 0;
    const productTitle = item.product?.title || 'Modelo 3D';

    if (!itemDownloaded && !orderDownloaded) {
      // Exibe diálogo de confirmação
      setDownloadConfirmTarget({
        productId,
        productTitle,
        item,
        fileIndex: opts?.fileIndex,
        filename: opts?.filename,
        isPackage: opts?.isPackage,
      });
      return;
    }

    // Já baixou antes: download direto
    executeDownload(item, productId, opts);
  };

  // Clique em baixar pacote completo de todos os itens do pedido
  const handleDownloadAllPackage = () => {
    if (isRefunded) {
      onShowToast('Não é possível baixar arquivos de um pedido reembolsado.');
      return;
    }

    const firstItem = items[0];
    const targetProductId = firstItem?.product_id || firstItem?.product?.item_id || 0;

    if (!targetProductId) {
      onShowToast('Nenhum arquivo digital disponível neste pedido.');
      return;
    }

    if (!orderDownloaded) {
      setDownloadConfirmTarget({
        productId: targetProductId,
        productTitle: `Todos os Arquivos do Pedido #${order.order_id}`,
        item: firstItem,
        isPackage: true,
      });
      return;
    }

    executeDownload(firstItem, targetProductId, { isPackage: true });
  };

  // Executa o download real e marca como baixado
  const executeDownload = async (
    item?: OrderItem,
    productId?: number,
    opts?: { fileIndex?: number; filename?: string; isPackage?: boolean }
  ) => {
    const targetProductId = productId || item?.product_id || item?.product?.item_id || 0;
    if (!targetProductId) {
      onShowToast('Arquivo não encontrado para download.');
      return;
    }

    setIsDownloading(true);
    const now = new Date().toISOString();

    try {
      // 1. Marca no backend
      await markOrderDownloaded(order.order_id, item?.order_item_id);

      // 2. Atualiza localStorage
      try {
        const saved = localStorage.getItem('ugc_user_orders');
        if (saved) {
          const parsed: Order[] = JSON.parse(saved);
          const updated = parsed.map((o) =>
            o.order_id === order.order_id
              ? {
                  ...o,
                  downloaded_at: now,
                  items: o.items?.map((it) =>
                    !item || it.order_item_id === item.order_item_id
                      ? { ...it, downloaded_at: now }
                      : it
                  ),
                }
              : o
          );
          localStorage.setItem('ugc_user_orders', JSON.stringify(updated));
        }
      } catch {}

      // 3. Atualiza estado no componente pai
      const updatedOrder: Order = {
        ...order,
        downloaded_at: now,
        items: order.items?.map((it) =>
          !item || it.order_item_id === item.order_item_id
            ? { ...it, downloaded_at: now }
            : it
        ),
      };
      onOrderUpdated(updatedOrder);

      // 4. Inicia o download no navegador
      const downloadUrl = getDownload3DUrl(targetProductId, {
        fileIndex: opts?.fileIndex,
        filename: opts?.filename,
      });
      window.open(downloadUrl, '_blank');

      setDownloadConfirmTarget(null);
      onShowToast('Download iniciado! O direito ao reembolso deste pedido foi encerrado.');
    } catch {
      // Fallback: abre download mesmo se falhar request de status
      const downloadUrl = getDownload3DUrl(targetProductId, {
        fileIndex: opts?.fileIndex,
        filename: opts?.filename,
      });
      window.open(downloadUrl, '_blank');

      const updatedOrder: Order = {
        ...order,
        downloaded_at: now,
      };
      onOrderUpdated(updatedOrder);
      setDownloadConfirmTarget(null);
      onShowToast('Download iniciado.');
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-in fade-in duration-150">
      <div className="relative w-full max-w-2xl bg-white text-zinc-900 rounded-3xl border border-zinc-200 shadow-2xl overflow-hidden flex flex-col my-auto max-h-[90vh]">
        {/* Cabeçalho da Modal */}
        <div className="px-5 sm:px-6 py-4 border-b border-zinc-100 bg-zinc-50/70 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 border border-amber-500/20 flex items-center justify-center shrink-0">
              <FolderArchive className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base font-bold text-zinc-900">
                  Arquivos do Pedido #{order.order_id}
                </h3>
                <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-zinc-200/70 text-zinc-700">
                  {items.length} {items.length === 1 ? 'item' : 'itens'}
                </span>
              </div>
              <p className="text-xs text-zinc-500 font-mono">
                TX: {order.transaction_code} • {new Date(order.created_at).toLocaleDateString('pt-BR')}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 hover:bg-zinc-200/60 transition-colors cursor-pointer"
            title="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Banner Informativo de Reembolso / Download */}
        <div className="px-5 sm:px-6 pt-4">
          {isRefunded ? (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 flex items-start gap-2.5">
              <Ban className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold block text-rose-950">Pedido Reembolsado</span>
                <p className="text-[11px] text-rose-800 leading-relaxed">
                  O valor deste pedido foi estornado. Os arquivos digitais foram desativados e não podem mais ser baixados.
                </p>
              </div>
            </div>
          ) : orderDownloaded ? (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
              <Lock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold block text-amber-950">Arquivos Já Baixados (Sem Reembolso)</span>
                <p className="text-[11px] text-amber-800 leading-relaxed">
                  O download deste pedido já foi realizado. Conforme as regras de produtos digitais, o direito ao reembolso foi permanentemente encerrado. Você pode baixar os arquivos novamente a qualquer momento.
                </p>
              </div>
            </div>
          ) : (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold block text-emerald-950">Arquivos Prontos para Download</span>
                <p className="text-[11px] text-emerald-800 leading-relaxed">
                  Ao clicar para baixar qualquer arquivo 3D, o item é considerado consumido e o direito ao reembolso do pedido é encerrado.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Botão de Download do Pacote Completo (se houver mais de 1 item e não reembolsado) */}
        {items.length > 1 && !isRefunded && (
          <div className="px-5 sm:px-6 pt-3">
            <div className="p-3.5 rounded-2xl bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border border-amber-500/20 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-700 flex items-center justify-center shrink-0">
                  <FolderDown className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-bold text-xs text-zinc-900 block">
                    Baixar Pasta Completa ({items.length} Itens em ZIP)
                  </span>
                  <span className="text-[11px] text-zinc-500">
                    Inclui todos os modelos 3D e texturas deste pedido
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleDownloadAllPackage}
                className="w-full sm:w-auto h-9 px-4 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Baixar Todos (ZIP)</span>
              </button>
            </div>
          </div>
        )}

        {/* Lista Simples e Organizada dos Itens e Arquivos */}
        <div className="px-5 sm:px-6 py-4 overflow-y-auto space-y-3 flex-1">
          <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5 px-0.5">
            <Package className="w-3.5 h-3.5 text-zinc-500" />
            <span>Itens Digitais Disponíveis ({items.length})</span>
          </div>

          {items.map((item, idx) => {
            const product = item.product;
            if (!product) return null;

            const imageSrc = resolveFileUrl(product.image_front_url || product.thumbnail_url);
            const files = getProductFiles(item);
            const sellerName = item.seller?.username || product.creator?.username || 'Vendedor Autor';
            const itemDownloaded = Boolean(item.downloaded_at || order.downloaded_at);

            return (
              <div
                key={item.order_item_id || idx}
                className="p-4 rounded-2xl bg-zinc-50/80 border border-zinc-200 hover:border-zinc-300 transition-all space-y-3"
              >
                {/* Linha Principal do Produto */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-13 h-13 rounded-xl bg-white border border-zinc-200/80 flex items-center justify-center overflow-hidden shrink-0 p-1">
                      {imageSrc ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={imageSrc}
                          alt={product.title}
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <ProductPlaceholder />
                      )}
                    </div>

                    <div className="min-w-0 space-y-0.5">
                      <h4 className="font-bold text-xs sm:text-sm text-zinc-900 truncate" title={product.title}>
                        {product.title}
                      </h4>
                      <p className="text-[11px] text-zinc-500 truncate">
                        Vendedor: @{sellerName} • ID do Item: #{product.item_id}
                      </p>
                      <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                        <span className="text-[10px] font-bold text-zinc-700 bg-zinc-200/70 px-1.5 py-0.5 rounded">
                          Qtd: {item.quantity}x
                        </span>
                        <span className="text-[10px] font-bold text-zinc-700 bg-zinc-200/70 px-1.5 py-0.5 rounded">
                          {formatBRL(Number(product.price || item.price_at_purchase || 0) * item.quantity)}
                        </span>
                        {itemDownloaded && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-800 bg-amber-100 border border-amber-300 px-1.5 py-0.5 rounded">
                            <Lock className="w-2.5 h-2.5 text-amber-600" />
                            <span>Baixado</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Ação rápida se houver apenas 1 arquivo para este item */}
                  {files.length <= 1 && (
                    <div className="flex items-center justify-end shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-zinc-200/60">
                      {isRefunded ? (
                        <span className="text-xs text-rose-600 font-semibold flex items-center gap-1">
                          <Ban className="w-3.5 h-3.5" />
                          <span>Revogado</span>
                        </span>
                      ) : files.length > 0 ? (
                        <button
                          type="button"
                          onClick={() => handleInitiateDownload(item)}
                          className="w-full sm:w-auto h-9 px-4 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
                          title={itemDownloaded ? 'Baixar novamente' : 'Baixar arquivo 3D'}
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>
                            {itemDownloaded ? 'Baixar Novamente' : `Baixar (.${files[0]?.format || 'rbxm'})`}
                          </span>
                        </button>
                      ) : (
                        <span className="text-xs text-zinc-400 italic">Arquivo indisponível</span>
                      )}
                    </div>
                  )}
                </div>

                {/* Sub-lista se o produto possuir múltiplos arquivos (ex: .rbxm + .obj + texturas) */}
                {files.length > 1 && (
                  <div className="p-2.5 rounded-xl bg-white border border-zinc-200/70 space-y-2">
                    <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider block">
                      Arquivos incluídos neste modelo ({files.length}):
                    </span>
                    <div className="space-y-1.5">
                      {files.map((file, fIdx) => (
                        <div
                          key={fIdx}
                          className="flex items-center justify-between p-2 rounded-lg bg-zinc-50 border border-zinc-100 gap-2 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold uppercase bg-amber-100 text-amber-800 border border-amber-200">
                              .{file.format || '3D'}
                            </span>
                            <span className="text-zinc-800 font-medium truncate" title={file.filename}>
                              {file.filename}
                            </span>
                          </div>

                          {!isRefunded && (
                            <button
                              type="button"
                              onClick={() =>
                                handleInitiateDownload(item, {
                                  fileIndex: fIdx,
                                  filename: file.filename,
                                })
                              }
                              className="px-2.5 py-1 rounded-lg bg-zinc-200/80 hover:bg-amber-600 hover:text-white text-zinc-700 text-[11px] font-semibold transition-colors flex items-center gap-1 cursor-pointer shrink-0"
                            >
                              <Download className="w-3 h-3" />
                              <span>Baixar</span>
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Rodapé da Modal */}
        <div className="px-5 sm:px-6 py-3.5 bg-zinc-50 border-t border-zinc-200/80 flex items-center justify-between text-xs">
          <span className="text-zinc-500 text-[11px]">
            {orderDownloaded
              ? 'Arquivos liberados para download ilimitado.'
              : 'Clique em Baixar para obter seus arquivos (.rbxm).'}
          </span>

          <button
            type="button"
            onClick={onClose}
            className="h-8.5 px-4 rounded-xl border border-zinc-300 hover:bg-zinc-200/60 text-zinc-700 text-xs font-semibold transition-colors cursor-pointer"
          >
            Fechar
          </button>
        </div>
      </div>

      {/* Modal Interno de Confirmação de Renúncia ao Reembolso no Download */}
      {downloadConfirmTarget && (
        <div className="fixed inset-0 z-60 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-100">
          <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-md w-full space-y-4 shadow-2xl border border-zinc-200 animate-in zoom-in-95">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-base font-bold text-zinc-900">
                  Aviso de Renúncia ao Reembolso
                </h4>
                <p className="text-xs text-zinc-500 truncate" title={downloadConfirmTarget.productTitle}>
                  {downloadConfirmTarget.productTitle}
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-2 leading-relaxed">
              <p>
                Por se tratar de arquivos digitais entregues eletronicamente (modelos 3D e ativos digitais), o produto é considerado consumido no momento em que o download é iniciado.
              </p>
              <div className="p-2.5 rounded-lg bg-amber-100/70 border border-amber-300 font-bold text-amber-950 flex items-start gap-2">
                <Lock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span>
                  Você <span className="underline">não terá mais direito ao reembolso ou estorno</span> deste pedido após iniciar o download.
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDownloadConfirmTarget(null)}
                disabled={isDownloading}
                className="h-9.5 rounded-xl border border-zinc-200 hover:bg-zinc-100 text-zinc-700 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancelar
              </button>

              <button
                type="button"
                onClick={() =>
                  executeDownload(
                    downloadConfirmTarget.item,
                    downloadConfirmTarget.productId,
                    {
                      fileIndex: downloadConfirmTarget.fileIndex,
                      filename: downloadConfirmTarget.filename,
                      isPackage: downloadConfirmTarget.isPackage,
                    }
                  )
                }
                disabled={isDownloading}
                className="h-9.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold transition-all shadow-md flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 active:scale-95"
              >
                {isDownloading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Baixando...</span>
                  </>
                ) : (
                  <>
                    <Download className="w-3.5 h-3.5" />
                    <span>Confirmar e Baixar</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Export para retrocompatibilidade
export const OrderCapsuleModal = OrderFilesModal;
