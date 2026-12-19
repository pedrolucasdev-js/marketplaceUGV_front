'use client';

import React from 'react';
import { TbPhoto as ImageIcon, TbLayout, TbUpload, TbLoader2, TbTrash, TbCamera, TbAlignLeft, TbAlignCenter, TbAlignRight } from 'react-icons/tb';
import { HeroLayoutMode, HeroTextAlign, resolveFileUrl } from '@/lib/api';

interface HeroTabLayoutProps {
  layoutMode: HeroLayoutMode;
  setLayoutMode: (mode: HeroLayoutMode) => void;
  bannerUrl: string;
  setBannerUrl: (url: string) => void;
  imageUrl: string;
  setImageUrl: (url: string) => void;
  overlayOpacity: number;
  setOverlayOpacity: (opacity: number) => void;
  textAlign: HeroTextAlign;
  setTextAlign: (align: HeroTextAlign) => void;
  isUploadingBanner: boolean;
  onBannerUpload: (file: File) => void;
  isUploadingImage: boolean;
  onImageUpload: (file: File) => void;
}

export function HeroTabLayout({
  layoutMode,
  setLayoutMode,
  bannerUrl,
  setBannerUrl,
  imageUrl,
  setImageUrl,
  overlayOpacity,
  setOverlayOpacity,
  textAlign,
  setTextAlign,
  isUploadingBanner,
  onBannerUpload,
  isUploadingImage,
  onImageUpload,
}: HeroTabLayoutProps) {
  return (
    <div className="space-y-6 animate-in fade-in">
      <div>
        <h3 className="text-sm font-semibold text-foreground">
          Modo Visual e Disposição dos Elementos
        </h3>
        <p className="text-xs text-muted-foreground">
          Escolha como a capa da loja será apresentada para os compradores.
        </p>
      </div>

      {/* Grid de Escolha dos Modos */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Opção 1: Banner Panorâmico Atrás */}
        <div
          onClick={() => setLayoutMode('banner_background')}
          className={`p-5 rounded-xl border-2 transition-all cursor-pointer flex flex-col justify-between ${
            layoutMode === 'banner_background'
              ? 'border-indigo-600 bg-indigo-50/40 shadow-xs ring-2 ring-indigo-600/10'
              : 'border-border hover:border-border bg-card'
          }`}
        >
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <ImageIcon className="w-4 h-4 text-indigo-600" />
                Banner Panorâmico no Fundo
              </span>
              {layoutMode === 'banner_background' && (
                <span className="w-5 h-5 rounded-full bg-primary text-white flex items-center justify-center text-[10px]">
                  ✓
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Uma arte panorâmica ampla preenche 100% da largura atrás dos textos, com máscara de
              escurecimento configurável.
            </p>
          </div>

          <div className="mt-4 h-16 rounded-lg bg-gradient-to-r from-blue-900 via-indigo-950 to-purple-950 p-2 flex items-center justify-center border border-slate-700">
            <span className="text-[10px] font-semibold text-white/70">
              [ Banner Panorâmico 1920x600 ]
            </span>
          </div>
        </div>

        {/* Opção 2: Imagem Única no Canto */}
        <div
          onClick={() => setLayoutMode('side_image')}
          className={`p-5 rounded-xl border-2 transition-all cursor-pointer flex flex-col justify-between ${
            layoutMode === 'side_image'
              ? 'border-indigo-600 bg-indigo-50/40 shadow-xs ring-2 ring-indigo-600/10'
              : 'border-border hover:border-border bg-card'
          }`}
        >
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <TbLayout className="w-4 h-4 text-indigo-600" />
                Imagem Única no Canto (Card 3D)
              </span>
              {layoutMode === 'side_image' && (
                <span className="w-5 h-5 rounded-full bg-primary text-white flex items-center justify-center text-[10px]">
                  ✓
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Layout split moderno para marketplace de itens digitais: texto descritivo e chamativo à
              esquerda e um card glossy com o item 3D no canto direito.
            </p>
          </div>

          <div className="mt-4 h-16 rounded-lg bg-slate-900 p-2 flex items-center justify-between border border-slate-700">
            <div className="space-y-1 pl-2">
              <div className="w-20 h-2 bg-blue-400 rounded-full" />
              <div className="w-24 h-1.5 bg-slate-400 rounded-full" />
            </div>
            <div className="w-12 h-12 rounded-lg bg-zinc-800 border border-zinc-700 flex items-center justify-center text-[10px] text-zinc-400">
              3D
            </div>
          </div>
        </div>
      </div>

      {/* Uploads de Imagens Sempre via Arquivo */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
        {/* Campo Banner Atrás */}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-foreground flex items-center justify-between">
            <span>Banner de Fundo (Upload de Arquivo)</span>
            <span className="text-[11px] text-muted-foreground font-normal">Recomendado: 1920x600px PNG/JPG/WebP</span>
          </label>

          {bannerUrl ? (
            <div className="relative rounded-xl overflow-hidden border border-border bg-slate-900 group shadow-xs">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={resolveFileUrl(bannerUrl)}
                alt="Banner de Fundo Carregado"
                className="w-full h-32 object-cover object-center group-hover:opacity-90 transition-opacity"
              />
              <div className="absolute inset-0 bg-black/40 flex items-center justify-between p-3">
                <span className="px-2.5 py-1 rounded-full bg-emerald-500/90 text-white text-[10px] font-semibold shadow-xs">
                  ✓ Banner Carregado
                </span>
                <div className="flex items-center gap-1.5">
                  <label
                    className="px-3 py-1.5 rounded-lg bg-card hover:bg-muted text-foreground text-xs font-semibold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
                    title="Trocar arquivo de banner"
                  >
                    {isUploadingBanner ? (
                      <TbLoader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <TbUpload className="w-3.5 h-3.5" />
                    )}
                    <span>{isUploadingBanner ? 'Enviando...' : 'Trocar Arquivo'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={isUploadingBanner}
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) onBannerUpload(file);
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => setBannerUrl('')}
                    disabled={isUploadingBanner}
                    className="p-1.5 rounded-lg bg-red-600/90 hover:bg-red-600 text-white transition-colors cursor-pointer"
                    title="Remover banner"
                  >
                    <TbTrash className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <label
              className={`h-32 rounded-xl border-2 border-dashed border-border hover:border-indigo-500 bg-muted/50 hover:bg-indigo-50/30 text-muted-foreground hover:text-indigo-600 transition-all flex flex-col items-center justify-center gap-2 cursor-pointer p-4 text-center ${
                isUploadingBanner ? 'opacity-60 pointer-events-none' : ''
              }`}
            >
              {isUploadingBanner ? (
                <>
                  <TbLoader2 className="w-6 h-6 animate-spin text-indigo-600" />
                  <span className="text-xs font-semibold text-foreground">Enviando arquivo de banner...</span>
                </>
              ) : (
                <>
                  <div className="w-10 h-10 rounded-lg bg-card border border-border text-indigo-600 flex items-center justify-center shadow-xs">
                    <TbUpload className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-foreground block">
                      Selecionar Arquivo do Banner
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      Formatos aceitos: PNG, JPG, WebP
                    </span>
                  </div>
                </>
              )}
              <input
                type="file"
                accept="image/*"
                disabled={isUploadingBanner}
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onBannerUpload(file);
                }}
              />
            </label>
          )}
        </div>

        {/* Campo Imagem no Canto */}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-foreground flex items-center justify-between">
            <span>Imagem Única no Canto / Item 3D</span>
            <span className="text-[11px] text-muted-foreground font-normal">Recomendado: 800x600px PNG/JPG</span>
          </label>

          {imageUrl ? (
            <div className="relative rounded-xl overflow-hidden border border-border bg-zinc-950 group shadow-xs">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={resolveFileUrl(imageUrl)}
                alt="Imagem do Canto Carregada"
                className="w-full h-32 object-contain group-hover:scale-105 transition-transform"
              />
              <div className="absolute inset-0 bg-black/40 flex items-center justify-between p-3">
                <span className="px-2.5 py-1 rounded-full bg-emerald-500/90 text-white text-[10px] font-semibold shadow-xs">
                  ✓ Imagem Carregada
                </span>
                <div className="flex items-center gap-1.5">
                  <label
                    className="px-3 py-1.5 rounded-lg bg-card hover:bg-muted text-foreground text-xs font-semibold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
                    title="Trocar arquivo de imagem"
                  >
                    {isUploadingImage ? (
                      <TbLoader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <TbUpload className="w-3.5 h-3.5" />
                    )}
                    <span>{isUploadingImage ? 'Enviando...' : 'Trocar Arquivo'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={isUploadingImage}
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) onImageUpload(file);
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => setImageUrl('')}
                    disabled={isUploadingImage}
                    className="p-1.5 rounded-lg bg-red-600/90 hover:bg-red-600 text-white transition-colors cursor-pointer"
                    title="Remover imagem"
                  >
                    <TbTrash className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <label
              className={`h-32 rounded-xl border-2 border-dashed border-border hover:border-indigo-500 bg-muted/50 hover:bg-indigo-50/30 text-muted-foreground hover:text-indigo-600 transition-all flex flex-col items-center justify-center gap-2 cursor-pointer p-4 text-center ${
                isUploadingImage ? 'opacity-60 pointer-events-none' : ''
              }`}
            >
              {isUploadingImage ? (
                <>
                  <TbLoader2 className="w-6 h-6 animate-spin text-indigo-600" />
                  <span className="text-xs font-semibold text-foreground">Enviando imagem de destaque...</span>
                </>
              ) : (
                <>
                  <div className="w-10 h-10 rounded-lg bg-card border border-border text-indigo-600 flex items-center justify-center shadow-xs">
                    <TbCamera className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-foreground block">
                      Selecionar Imagem do Computador
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      Formatos aceitos: PNG transparente, JPG
                    </span>
                  </div>
                </>
              )}
              <input
                type="file"
                accept="image/*"
                disabled={isUploadingImage}
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onImageUpload(file);
                }}
              />
            </label>
          )}
        </div>
      </div>

      {/* Controles de Alinhamento e Máscara */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
        {/* Slider Opacidade */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-foreground">
              Opacidade do Overlay de Fundo
            </label>
            <span className="text-xs font-semibold text-indigo-600">{overlayOpacity}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="90"
            step="5"
            value={overlayOpacity}
            onChange={(e) => setOverlayOpacity(Number(e.target.value))}
            className="w-full accent-indigo-600 cursor-pointer"
          />
          <p className="text-[11px] text-muted-foreground">
            Ajuste para deixar o fundo mais escuro e garantir que o texto fique 100% legível.
          </p>
        </div>

        {/* Alinhamento do Texto */}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-foreground">Alinhamento do Texto</label>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTextAlign('left')}
              className={`flex-1 h-10 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                textAlign === 'left'
                  ? 'border-indigo-600 bg-indigo-50 text-indigo-700 shadow-xs'
                  : 'border-border text-muted-foreground hover:bg-muted/50'
              }`}
            >
              <TbAlignLeft className="w-3.5 h-3.5" />
              <span>Esquerda</span>
            </button>
            <button
              type="button"
              onClick={() => setTextAlign('center')}
              className={`flex-1 h-10 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                textAlign === 'center'
                  ? 'border-indigo-600 bg-indigo-50 text-indigo-700 shadow-xs'
                  : 'border-border text-muted-foreground hover:bg-muted/50'
              }`}
            >
              <TbAlignCenter className="w-3.5 h-3.5" />
              <span>Centro</span>
            </button>
            <button
              type="button"
              onClick={() => setTextAlign('right')}
              className={`flex-1 h-10 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                textAlign === 'right'
                  ? 'border-indigo-600 bg-indigo-50 text-indigo-700 shadow-xs'
                  : 'border-border text-muted-foreground hover:bg-muted/50'
              }`}
            >
              <TbAlignRight className="w-3.5 h-3.5" />
              <span>Direita</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

