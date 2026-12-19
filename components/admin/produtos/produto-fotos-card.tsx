'use client';

import React from 'react';
import { TbPhoto as ImageIcon, TbAlertCircle, TbLoader2, TbPlus, TbTrash, TbLibraryPhoto } from 'react-icons/tb';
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
    <div className="bg-card p-6 rounded-xl border border-border shadow-xs space-y-4">
      <div className="flex items-center justify-between pb-3 border-b border-border">
        <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <ImageIcon className="w-4 h-4 text-violet-600" />
          <span>Fotos Multi-Ângulo (Catálogo 3D)</span>
        </div>
        <span className="text-[11px] text-muted-foreground">Suporta PNG, JPG, WebP</span>
      </div>

      {imageUploadError && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
          <TbAlertCircle className="w-4 h-4 shrink-0 text-red-600" />
          <span>{imageUploadError}</span>
        </div>
      )}

      {/* Grid dos 4 Ângulos */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {angles.map((item) => (
          <div
            key={item.angle}
            className="p-3 rounded-xl bg-muted/50 border border-border flex flex-col items-center gap-2 text-center shadow-xs"
          >
            <span className="text-[11px] font-semibold text-muted-foreground ">
              {item.label}
            </span>
            <div className="w-full h-24 rounded-lg bg-card border border-border flex items-center justify-center overflow-hidden relative group">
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
                  <TbLoader2 className="w-5 h-5 text-white animate-spin" />
                </div>
              )}
            </div>

            <label className="w-full py-1.5 px-2 rounded-lg bg-card hover:bg-muted border border-border text-foreground text-[11px] font-semibold text-center cursor-pointer transition-colors shadow-xs">
              <span>{item.url ? 'Trocar' : 'Upload'}</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (file) onImageUpload(file, item.angle);
                }}
              />
            </label>
          </div>
        ))}
      </div>

      {/* Seção de Fotos Adicionais da Galeria */}
      <div className="pt-3 border-t border-border space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <TbLibraryPhoto className="w-3.5 h-3.5 text-indigo-600" />
              <span>Mídia da galeria ({galleryImages.length} fotos)</span>
            </span>
            <p className="text-[10px] text-muted-foreground">
              Fotos adicionais e vídeos MP4 ou WebM.
            </p>
          </div>

          <label className="py-1.5 px-3 rounded-lg bg-primary hover:bg-indigo-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors shadow-xs">
            {isUploadingGallery ? (
              <TbLoader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <TbPlus className="w-3.5 h-3.5" />
            )}
            <span>Adicionar fotos ou vídeos</span>
            <input
              type="file"
              multiple
              accept="image/*,.mp4,.webm,video/mp4,video/webm"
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
                className="relative w-20 h-20 rounded-lg bg-muted/50 border border-border p-1 flex items-center justify-center shrink-0 group"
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
                  <TbTrash className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

