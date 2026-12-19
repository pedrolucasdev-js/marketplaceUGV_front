'use client';

import React, { useState, useMemo } from 'react';
import { TbBox, TbDownload, TbMovie, TbZoomIn, TbEye, TbPhoto as ImageIcon, TbFileZip } from 'react-icons/tb';
import { Product, Product3DFile, resolveFileUrl, getDownload3DUrl } from '@/lib/api';
import { getUgcCategory } from '@/lib/ugc-policy';
import { isFormatRenderable3D } from '@/lib/thumbnail-generator';
import { ProductPlaceholder } from './product-icons';
import { Product3DViewer } from './product-3d-viewer';
import { useAuth } from '@/context/auth-context';

interface ProductGalleryProps {
  product: Product;
}

interface GalleryAngle {
  id: string;
  label: string;
  url: string;
}

export function ProductGallery({ product }: ProductGalleryProps) {
  const { user } = useAuth();
  // Coletar todos os ângulos e imagens adicionais da galeria
  const images: GalleryAngle[] = useMemo(() => {
    const list: GalleryAngle[] = [];

    if (product.image_front_url) {
      list.push({ id: 'front', label: 'Frente', url: resolveFileUrl(product.image_front_url) });
    }
    if (product.image_back_url) {
      list.push({ id: 'back', label: 'Costas', url: resolveFileUrl(product.image_back_url) });
    }
    if (product.image_left_url) {
      list.push({ id: 'left', label: 'Lado Esq.', url: resolveFileUrl(product.image_left_url) });
    }
    if (product.image_right_url) {
      list.push({ id: 'right', label: 'Lado Dir.', url: resolveFileUrl(product.image_right_url) });
    }
    if (product.thumbnail_url && !list.some((it) => it.url === resolveFileUrl(product.thumbnail_url))) {
      list.push({ id: 'thumb', label: 'Capa', url: resolveFileUrl(product.thumbnail_url) });
    }

    if (Array.isArray(product.preview_images)) {
      product.preview_images.forEach((pUrl, idx) => {
        const resolved = resolveFileUrl(pUrl);
        if (resolved && !list.some((it) => it.url === resolved)) {
          list.push({ id: `preview-${idx}`, label: `Foto ${idx + 1}`, url: resolved });
        }
      });
    }

    return list;
  }, [product]);

  const videos = product.preview_videos ?? [];
  const [viewMode, setViewMode] = useState<'photos' | '3d' | 'video'>(() => images.length || !videos.length ? 'photos' : 'video');
  const [activeIndex, setActiveIndex] = useState(0);
  const [videoIndex, setVideoIndex] = useState(0);
  const [isZoomed, setIsZoomed] = useState(false);

  const currentImage = images[activeIndex] || images[0] || null;
  const canPreview = Number(product.price) === 0 || Boolean(user && (user.user_id === product.creator_id || user.role === 'admin'));
  const has3D = canPreview && Boolean(product.model_3d_url) && (!getUgcCategory(product.asset_type) ||
    isFormatRenderable3D(product.model_3d_format));
  const download3DUrl = has3D ? getDownload3DUrl(product.item_id) : null;

  const files3D: Product3DFile[] = useMemo(() => {
    if (!product.model_3d_files) return [];
    if (Array.isArray(product.model_3d_files)) return product.model_3d_files;
    if (typeof product.model_3d_files === 'string') {
      try {
        const parsed = JSON.parse(product.model_3d_files);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }
    return [];
  }, [product.model_3d_files]);

  const isMultiFile = files3D.length > 1;

  return (
    <div className="flex flex-col gap-4">
      {/* Barra de alternância: Fotos / Ângulos vs 3D Interativo */}
      {has3D && (
        <div className="flex items-center justify-between bg-zinc-100 dark:bg-zinc-900 p-1.5 rounded-2xl border border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setViewMode('photos')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${viewMode === 'photos'
                  ? 'bg-white dark:bg-zinc-800 text-[#00a2ff] shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>Fotos e Ângulos ({images.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setViewMode('3d')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${viewMode === '3d'
                  ? 'bg-[#00a2ff] text-white shadow-xs shadow-blue-500/25'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                }`}
            >
              <TbBox className="w-3.5 h-3.5" />
              <span>Visualizador 3D</span>
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            </button>
          </div>
          {/* 
          {download3DUrl && (
            <a
              href={download3DUrl}
              download
              className="text-[11px] font-semibold text-zinc-500 hover:text-[#00a2ff] flex items-center gap-1.5 px-2.5 py-1 transition-colors"
              title={isMultiFile ? 'Baixar pacote completo compactado (.ZIP)' : 'Baixar arquivo 3D'}
            >
              {isMultiFile ? (
                <>
                  <FolderArchive className="w-3.5 h-3.5 text-indigo-500" />
                  <span className="hidden sm:inline font-bold text-indigo-600 dark:text-indigo-400">
                    ZIP ({files3D.length} arqs)
                  </span>
                </>
              ) : (
                <>
                  <Download className="w-3 h-3" />
                  <span className="hidden sm:inline">Download</span>
                </>
              )}
            </a>
          )} */}
        </div>
      )}

      {/* Visualizador Principal: Fotos OU 3D WebGL */}
      {viewMode === '3d' && has3D && product.model_3d_url ? (
        <Product3DViewer
          modelUrl={product.model_3d_url}
          files={files3D}
          filename={product.model_3d_filename}
          format={product.model_3d_format}
          productId={product.item_id}
        />
      ) : viewMode === 'video' && videos[videoIndex] ? (
        <video key={videos[videoIndex]} src={resolveFileUrl(videos[videoIndex])} controls playsInline preload="metadata"
          aria-label={`${product.title} · Vídeo ${videoIndex + 1}`}
          className="aspect-square w-full rounded-3xl border border-border bg-black object-contain"
        />
      ) : (
        <div className="relative w-full aspect-square bg-gradient-to-b from-[#f8f9fa] to-[#eef1f3] dark:from-zinc-900 dark:to-zinc-950 rounded-3xl border border-zinc-200 dark:border-zinc-800 overflow-hidden flex items-center justify-center p-6 shadow-sm group">
          {currentImage?.url ? (
            <img
              src={currentImage.url}
              alt={`${product.title} - ${currentImage.label}`}
              className={`w-full h-full object-contain drop-shadow-md transition-transform duration-300 ${isZoomed ? 'scale-125 cursor-zoom-out' : 'group-hover:scale-105 cursor-zoom-in'
                }`}
              onClick={() => setIsZoomed(!isZoomed)}
            />
          ) : (
            <ProductPlaceholder />
          )}

          {/* Badge do ângulo atual */}
          {currentImage && (
            <div className="absolute top-4 left-4 px-3 py-1 rounded-full bg-white/90 dark:bg-black/80 backdrop-blur-md border border-zinc-200/80 dark:border-zinc-700/80 text-zinc-700 dark:text-zinc-200 text-xs font-semibold shadow-xs flex items-center gap-1.5">
              <TbEye className="w-3.5 h-3.5 text-[#00a2ff]" />
              <span>{currentImage.label}</span>
            </div>
          )}

          {/* Botão de Zoom */}
          {currentImage?.url && (
            <button
              type="button"
              onClick={() => setIsZoomed(!isZoomed)}
              aria-label="Alternar Zoom"
              className="absolute top-4 right-4 p-2 rounded-full bg-white/90 dark:bg-black/80 backdrop-blur-md border border-zinc-200/80 dark:border-zinc-700/80 text-zinc-700 dark:text-zinc-200 hover:text-[#00a2ff] transition-colors shadow-xs"
            >
              <TbZoomIn className="w-4 h-4" />
            </button>
          )}

          {/* Atalho para alternar para visualização 3D */}
          {has3D && (
            <button
              type="button"
              onClick={() => setViewMode('3d')}
              className="absolute bottom-4 left-4 right-4 flex items-center justify-between p-2.5 rounded-2xl bg-black/80 hover:bg-black/95 backdrop-blur-md text-white border border-zinc-700/60 shadow-lg transition-all group/btn cursor-pointer"
            >
              <span className="flex items-center gap-2 text-xs font-bold">
                <TbBox className="w-4 h-4 text-[#00a2ff] group-hover/btn:rotate-12 transition-transform" />
                <span>Abrir Modelo 3D Interativo ({product.model_3d_format?.toUpperCase() || '3D'})</span>
              </span>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#00a2ff] text-white font-bold">
                Girar em 360°
              </span>
            </button>
          )}
        </div>
      )}

      {/* Miniaturas dos Ângulos e Fotos Adicionais */}
      <div className="flex items-center gap-3 overflow-x-auto pb-1 scrollbar-thin">
        {/* Botão para ativar 3D na lista de miniaturas */}
        {has3D && (
          <button
            type="button"
            onClick={() => setViewMode('3d')}
            className={`relative flex-shrink-0 w-20 h-20 rounded-2xl p-2 border-2 transition-all flex flex-col items-center justify-center cursor-pointer ${viewMode === '3d'
                ? 'border-[#00a2ff] bg-blue-500/10 shadow-md ring-2 ring-[#00a2ff]/20'
                : 'border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900 hover:border-zinc-300 opacity-80 hover:opacity-100'
              }`}
          >
            <TbBox className="w-6 h-6 text-[#00a2ff] mb-1 animate-bounce" />
            <span className="px-1.5 py-0.5 rounded-md bg-[#00a2ff] text-white text-[9px] font-bold">
              3D Live
            </span>
          </button>
        )}

        {images.map((img, idx) => (
          <button
            key={img.id}
            type="button"
            onClick={() => {
              setViewMode('photos');
              setActiveIndex(idx);
              setIsZoomed(false);
            }}
            className={`relative flex-shrink-0 w-20 h-20 rounded-2xl p-2 bg-[#f8f9fa] dark:bg-zinc-900 border-2 transition-all flex flex-col items-center justify-center cursor-pointer ${viewMode === 'photos' && activeIndex === idx
                ? 'border-[#00a2ff] shadow-md ring-2 ring-[#00a2ff]/20'
                : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 opacity-80 hover:opacity-100'
              }`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={img.url}
              alt={img.label}
              className="w-full h-full object-contain"
            />
            <span className="absolute bottom-1 px-1.5 py-0.5 rounded-md bg-black/70 text-white text-[9px] font-bold">
              {img.label}
            </span>
          </button>
        ))}
        {videos.map((url, index) => (
          <button key={url} type="button" aria-pressed={viewMode === 'video' && videoIndex === index}
            onClick={() => { setVideoIndex(index); setViewMode('video'); }}
            className="flex size-20 shrink-0 flex-col items-center justify-center gap-1 rounded-2xl border-2 border-border bg-muted text-xs font-semibold hover:border-blue-400 aria-pressed:border-blue-500"
          >
            <TbMovie aria-hidden="true" className="size-5 text-blue-500" />
            Vídeo {index + 1}
          </button>
        ))}
      </div>
    </div>
  );
}
