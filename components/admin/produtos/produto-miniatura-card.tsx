'use client';

import React from 'react';
import { TbPhoto as ImageIcon, TbLoader2, TbTrash, TbBox } from 'react-icons/tb';
import { resolveFileUrl } from '@/lib/api';

interface ProdutoMiniaturaCardProps {
  thumbnailUrl: string;
  setThumbnailUrl: (val: string) => void;
  uploadingAngle: 'thumb' | 'front' | 'back' | 'left' | 'right' | null;
  onImageUpload: (
    file: File,
    angle: 'thumb' | 'front' | 'back' | 'left' | 'right'
  ) => void;
  model3DUrl: string;
  isGenerating3DThumb: boolean;
  onGenerate3DThumbnail: () => void;
}

export function ProdutoMiniaturaCard({
  thumbnailUrl,
  setThumbnailUrl,
  uploadingAngle,
  onImageUpload,
  model3DUrl,
  isGenerating3DThumb,
  onGenerate3DThumbnail,
}: ProdutoMiniaturaCardProps) {
  return (
    <div className="bg-card p-6 rounded-xl border border-border shadow-xs space-y-4">
      <div className="flex items-center gap-2 pb-3 border-b border-border text-sm font-semibold text-foreground">
        <ImageIcon className="w-4 h-4 text-indigo-600" />
        <span>Miniatura Principal</span>
      </div>

      <div className="w-full h-48 rounded-xl bg-muted/50 border border-border flex flex-col items-center justify-center overflow-hidden relative group">
        {thumbnailUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={resolveFileUrl(thumbnailUrl)}
            alt="Thumbnail"
            className="w-full h-full object-contain p-2"
          />
        ) : (
          <div className="flex flex-col items-center gap-2 text-muted-foreground text-xs">
            <ImageIcon className="w-8 h-8 text-slate-300" />
            <span>Nenhuma foto principal</span>
          </div>
        )}

        {uploadingAngle === 'thumb' && (
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center">
            <TbLoader2 className="w-6 h-6 text-white animate-spin" />
          </div>
        )}
      </div>

      <div className="flex gap-2">
        <label className="flex-1 py-2 px-3 rounded-lg bg-primary hover:bg-indigo-700 text-white text-xs font-semibold text-center cursor-pointer transition-colors shadow-xs">
          <span>Upload Miniatura</span>
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onImageUpload(file, 'thumb');
            }}
          />
        </label>

        {thumbnailUrl && (
          <button
            type="button"
            onClick={() => setThumbnailUrl('')}
            className="p-2 rounded-lg border border-border hover:bg-red-50 text-muted-foreground hover:text-red-600 transition-colors shadow-xs"
            title="Remover"
          >
            <TbTrash className="w-4 h-4" />
          </button>
        )}
      </div>

      {model3DUrl && (
        <button
          type="button"
          onClick={onGenerate3DThumbnail}
          disabled={isGenerating3DThumb}
          className="w-full py-2 px-3 rounded-lg bg-violet-50 hover:bg-violet-100 border border-violet-200 text-violet-700 text-xs font-semibold transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          {isGenerating3DThumb ? (
            <>
              <TbLoader2 className="w-3.5 h-3.5 animate-spin text-violet-600" />
              <span>Gerando Miniatura 3D...</span>
            </>
          ) : (
            <>
              <TbBox className="w-3.5 h-3.5 text-violet-600" />
              <span>Gerar Miniatura do Modelo 3D</span>
            </>
          )}
        </button>
      )}
    </div>
  );
}

