'use client';

import { HeroBannerMedia, HeroMedia } from '@/components/hero-media';
import heroFrame from '@/components/hero-frame.module.css';

import React from 'react';
import { TbArrowRight, TbTag } from 'react-icons/tb';
import { HeroLayoutMode, HeroTextAlign } from '@/lib/api';

interface HeroPreviewProps {
  previewDevice: 'desktop' | 'mobile';
  setPreviewDevice: (device: 'desktop' | 'mobile') => void;
  layoutMode: HeroLayoutMode;
  bannerUrl: string;
  imageUrl: string;
  overlayOpacity: number;
  textAlign: HeroTextAlign;
  showText?: boolean;
  tag: string;
  badge: string;
  title: string;
  subtitle: string;
  buttonText: string;
  buttonLink: string;
  showSecondaryButton: boolean;
  secondaryText: string;
}

export function HeroPreview({
  previewDevice,
  setPreviewDevice,
  layoutMode,
  bannerUrl,
  imageUrl,
  overlayOpacity,
  textAlign,
  showText = true,
  tag,
  badge,
  title,
  subtitle,
  buttonText,
  buttonLink,
  showSecondaryButton,
  secondaryText,
}: HeroPreviewProps) {
  return (
    <div className="bg-[#0b0d13] rounded-xl border border-zinc-800 p-4 sm:p-6 shadow-2xl relative overflow-hidden text-white">
      {/* Barra de Controle do Preview */}
      <div className="flex items-center justify-between pb-4 mb-4 border-b border-zinc-800/80">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-xs font-semibold text-zinc-300 ">
            Pré-visualização em Tempo Real (Loja)
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center p-1 rounded-lg bg-zinc-900 border border-zinc-800">
            <button
              type="button"
              onClick={() => setPreviewDevice('desktop')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                previewDevice === 'desktop'
                  ? 'bg-zinc-800 text-white shadow-xs'
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              Desktop
            </button>
            <button
              type="button"
              onClick={() => setPreviewDevice('mobile')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                previewDevice === 'mobile'
                  ? 'bg-zinc-800 text-white shadow-xs'
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              Mobile
            </button>
          </div>
        </div>
      </div>

      {/* CONTAINER DO HERO PREVIEW */}
      <div
        className={`${heroFrame.container} mx-auto transition-all duration-300 ${
          previewDevice === 'mobile' ? 'max-w-sm' : 'w-full'
        }`}
      >
        {layoutMode === 'banner_background' ? (
          /* MODO 1: BANNER ATRÁS (FULL BACKGROUND BANNER) */
          <div className={`${heroFrame.frame} flex items-center rounded-xl border border-zinc-800/80 bg-zinc-950 shadow-2xl`}>
            {bannerUrl ? (
              <HeroBannerMedia src={bannerUrl} alt="Banner Hero" />
            ) : (
              <div className="absolute inset-0 bg-gradient-to-r from-blue-900 via-indigo-950 to-purple-950" />
            )}

            {/* Máscara de Sobreposição com Opacidade Configurável */}
            <div
              className="absolute inset-0 bg-black transition-opacity"
              style={{ opacity: showText ? overlayOpacity / 100 : 0 }}
            />

            {/* Glows Decorativos */}
            <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-500/15 rounded-full blur-[140px] pointer-events-none" />
            <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-violet-500/15 rounded-full blur-[140px] pointer-events-none" />

            {/* Conteúdo Sobreposto */}
            <div
              hidden={!showText}
              className={`${heroFrame.copy} relative z-10 w-full max-w-3xl ${
                textAlign === 'center'
                  ? 'mx-auto text-center items-center'
                  : textAlign === 'right'
                  ? 'ml-auto text-right items-end'
                  : 'text-left items-start'
              }`}
            >
              {tag && (
                <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-blue-500/20 border border-blue-400/40 text-blue-300 text-[10px] font-semibold backdrop-blur-md">
                  <TbTag className="w-3 h-3 text-blue-400" />
                  <span>{tag}</span>
                </div>
              )}

              <h2 className={`${heroFrame.title} font-semibold text-white tracking-tight drop-shadow-lg`}>
                {title || 'Título Principal'}
              </h2>

              {subtitle && (
                <p className="text-xs sm:text-sm text-zinc-200/90 max-w-xl leading-relaxed drop-shadow-md">
                  {subtitle}
                </p>
              )}

              <div
                className={`flex flex-wrap items-center gap-2 ${
                  textAlign === 'center'
                    ? 'justify-center'
                    : textAlign === 'right'
                    ? 'justify-end'
                    : 'justify-start'
                }`}
              >
                {buttonText && (
                  <div className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-lg flex items-center gap-2 cursor-pointer">
                    <span>{buttonText}</span>
                    <TbArrowRight className="w-3.5 h-3.5" />
                  </div>
                )}
                {showSecondaryButton && secondaryText && (
                  <div className="px-4 py-2.5 rounded-lg bg-zinc-900/80 hover:bg-zinc-800 text-zinc-200 border border-zinc-700/80 text-xs font-semibold backdrop-blur-md cursor-pointer">
                    {secondaryText}
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          /* MODO 2: IMAGEM ÚNICA NO CANTO (SPLIT HERO) */
          <div className={`${heroFrame.frame} ${heroFrame.split} ${showText ? '' : heroFrame.onlyMedia} rounded-xl border border-zinc-800/80 bg-gradient-to-br from-[#0c0f17] via-[#090b10] to-[#0d0f18] shadow-2xl`}>
            <div className="absolute top-0 right-1/4 w-80 h-80 bg-blue-600/10 rounded-full blur-[120px] pointer-events-none" />

            {/* Texto à Esquerda */}
            <div hidden={!showText} className={`${heroFrame.copy} relative z-10 w-full text-left`}>
              {tag && (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/15 border border-blue-500/30 text-blue-400 text-[10px] font-semibold ">
                  <TbTag className="w-3 h-3 text-blue-400" />
                  <span>{tag}</span>
                </div>
              )}

              <h2 className={`${heroFrame.title} font-semibold text-white tracking-tight`}>
                {title || 'Título Principal'}
              </h2>

              {subtitle && (
                <p className="text-xs sm:text-sm text-zinc-400 max-w-xl leading-relaxed">
                  {subtitle}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2">
                {buttonText && (
                  <div className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-lg flex items-center gap-2 cursor-pointer">
                    <span>{buttonText}</span>
                    <TbArrowRight className="w-3.5 h-3.5" />
                  </div>
                )}
                {showSecondaryButton && secondaryText && (
                  <div className="px-4 py-2.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-300 text-xs font-semibold cursor-pointer">
                    {secondaryText}
                  </div>
                )}
              </div>
            </div>

            {/* Imagem Única de Destaque no Canto Direito */}
            <div className={`${heroFrame.media} relative z-10 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/60 p-3 shadow-xl group`}>
              <HeroMedia
                src={imageUrl || '/images/hero-wings.jpg'}
                alt="Destaque Hero"
                className="w-full h-full object-contain drop-shadow-[0_20px_30px_rgba(0,112,243,0.3)] transition-transform duration-500 group-hover:scale-105"
              />

              {showText && badge && (
                <div className="absolute top-3 right-3 px-3 py-1 rounded-full bg-zinc-900/90 border border-zinc-700/80 text-[10px] font-semibold text-zinc-200 backdrop-blur-md shadow-lg">
                  {badge}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

