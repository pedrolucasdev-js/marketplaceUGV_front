'use client';

import React from 'react';
import {
  Image as ImageIcon,
  AlertCircle,
  Loader2,
  Sparkles,
  Plus,
  Trash2,
} from 'lucide-react';
import { resolveFileUrl } from '@/lib/api';

interface ProdutoFotosCardProps {
  imageFrontUrl: string;
  imageBackUrl: string;
  imageLeftUrl: string;
  imageRightUrl: string;
  uploadingAngle: 'thumb' | 'front' | 'back' | 'left' | 'right' | null;
  imageUploadError: string | null;
  onImageUpload: (
    file: File,
    angle: 'thumb' | 'front' | 'back' | 'left' | 'right'
  ) => void;
  galleryImages: string[];
  isUploadingGallery: boolean;
  onUploadGalleryImages: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRemoveGalleryImage: (index: number) => void;
}

export function ProdutoFotosCard({
  imageFrontUrl,
  imageBackUrl,
  imageLeftUrl,
  imageRightUrl,
  uploadingAngle,
  imageUploadError,
  onImageUpload,
  galleryImages,
  isUploadingGallery,
  onUploadGalleryImages,
  onRemoveGalleryImage,
}: ProdutoFotosCardProps) {
  const angles: {
    label: string;
    url: string;
    angle: 'front' | 'back' | 'left' | 'right';
  }[] = [
    { label: 'Frente', url: imageFrontUrl, angle: 'front' },
    { label: 'Costas', url: imageBackUrl, angle: 'back' },
    { label: 'Lado Esq.', url: imageLeftUrl, angle: 'left' },
    { label: 'Lado Dir.', url: imageRightUrl, angle: 'right' },
  ];

  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <ImageIcon className="w-4 h-4 text-violet-600" />
          <span>Fotos Multi-Ângulo (Catálogo 3D)</span>
        </div>
        <span className="text-[11px] text-slate-400">Suporta PNG, JPG, WebP</span>
      </div>

      {imageUploadError && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
          <span>{imageUploadError}</span>
        </div>
      )}

      {/* Grid dos 4 Ângulos */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {angles.map((item) => (
          <div
            key={item.angle}
            className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-col items-center gap-2 text-center shadow-xs"
          >
            <span className="text-[11px] font-semibold text-slate-600 uppercase tracking-wider">
              {item.label}
            </span>
            <div className="w-full h-24 rounded-lg bg-white border border-slate-200 flex items-center justify-center overflow-hidden relative group">
              {item.url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={resolveFileUrl(item.url)}
                  alt={item.label}
                  className="w-full h-full object-contain"
                />
              ) : (
                <ImageIcon className="w-6 h-6 text-slate-300" />
              )}

              {uploadingAngle === item.angle && (
                <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center">
                  <Loader2 className="w-5 h-5 text-white animate-spin" />
                </div>
              )}
            </div>

            <label className="w-full py-1.5 px-2 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-semibold text-center cursor-pointer transition-colors shadow-xs">
              <span>{item.url ? 'Trocar' : 'Upload'}</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onImageUpload(file, item.angle);
                }}
              />
            </label>
          </div>
        ))}
      </div>

      {/* Seção de Fotos Adicionais da Galeria */}
      <div className="pt-3 border-t border-slate-100 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
              <span>Fotos Adicionais da Galeria ({galleryImages.length})</span>
            </span>
            <p className="text-[10px] text-slate-500">
              O banco salva todas as fotos adicionais para o cliente navegar na galeria.
            </p>
          </div>

          <label className="py-1.5 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors shadow-xs">
            {isUploadingGallery ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Plus className="w-3.5 h-3.5" />
            )}
            <span>+ Adicionar Fotos</span>
            <input
              type="file"
              multiple
              accept="image/*"
              disabled={isUploadingGallery}
              className="hidden"
              onChange={onUploadGalleryImages}
            />
          </label>
        </div>

        {galleryImages.length > 0 && (
          <div className="flex items-center gap-2.5 overflow-x-auto pb-2 scrollbar-thin">
            {galleryImages.map((imgUrl, idx) => (
              <div
                key={idx}
                className="relative w-20 h-20 rounded-xl bg-slate-50 border border-slate-200 p-1 flex items-center justify-center shrink-0 group"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={resolveFileUrl(imgUrl)}
                  alt={`Galeria ${idx + 1}`}
                  className="w-full h-full object-contain rounded-lg"
                />
                <button
                  type="button"
                  onClick={() => onRemoveGalleryImage(idx)}
                  className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center opacity-80 hover:opacity-100 transition-opacity cursor-pointer shadow-xs"
                  title="Remover foto"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

