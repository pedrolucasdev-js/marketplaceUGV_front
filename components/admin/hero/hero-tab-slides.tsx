'use client';

import { HeroMedia } from '@/components/hero-media';

import React from 'react';
import { TbPlus, TbStack2, TbEye, TbTrash, TbPhoto as ImageIcon, TbLoader2, TbUpload } from 'react-icons/tb';
import { HeroSlideItem } from '@/lib/api';

interface HeroTabSlidesProps {
  slides: HeroSlideItem[];
  setSlides: React.Dispatch<React.SetStateAction<HeroSlideItem[]>>;
  onAddSlide: () => void;
  onRemoveSlide: (idx: number) => void;
  onPreviewSlide: (slide: HeroSlideItem, idx: number) => void;
  uploadingSlideIndex: number | null;
  onSlideImageUpload: (index: number, file: File) => void;
}

export function HeroTabSlides({
  slides,
  setSlides,
  onAddSlide,
  onRemoveSlide,
  onPreviewSlide,
  uploadingSlideIndex,
  onSlideImageUpload,
}: HeroTabSlidesProps) {
  return (
    <div className="space-y-6 animate-in fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-foreground">
            Gerenciador de Múltiplos Slides
          </h3>
          <p className="text-xs text-muted-foreground">
            Crie campanhas sazonais (Halloween, Natal, Semana dos Criadores) em carrossel.
          </p>
        </div>

        <button
          type="button"
          onClick={onAddSlide}
          className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5 self-start sm:self-auto cursor-pointer transition-all shadow-xs"
        >
          <TbPlus className="w-3.5 h-3.5" />
          <span>Novo Slide</span>
        </button>
      </div>

      {slides.length === 0 ? (
        <div className="p-8 rounded-xl border-2 border-dashed border-border text-center space-y-3">
          <div className="w-12 h-12 rounded-xl bg-muted text-muted-foreground flex items-center justify-center mx-auto">
            <TbStack2 className="w-6 h-6" />
          </div>
          <div>
            <h4 className="text-xs font-semibold text-foreground">Nenhum slide secundário cadastrado</h4>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              A loja está exibindo o slide principal único. Clique em &quot;Novo Slide&quot; para
              adicionar rotação no carrossel.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {slides.map((s, idx) => (
            <div
              key={idx}
              className="p-4 rounded-xl border border-border bg-muted/70 space-y-3"
            >
              <div className="flex items-center justify-between border-b border-border pb-2.5">
                <span className="text-xs font-semibold text-foreground">
                  Slide #{idx + 1}: {s.tag || 'Destaque'}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onPreviewSlide(s, idx)}
                    className="px-2.5 py-1 rounded-lg bg-card border border-border text-[11px] font-semibold text-foreground hover:text-indigo-600 transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    <TbEye className="w-3 h-3" />
                    <span>Pré-visualizar</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onRemoveSlide(idx)}
                    className="p-1.5 rounded-lg text-muted-foreground hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                    title="Excluir este slide"
                  >
                    <TbTrash className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                <input
                  type="checkbox"
                  checked={s.showText !== false}
                  onChange={(event) => {
                    const showText = event.currentTarget.checked;
                    setSlides((previous) =>
                      previous.map((item, i) => (i === idx ? { ...item, showText } : item))
                    );
                  }}
                  className="size-4 accent-indigo-600"
                />
                Mostrar texto e botões
              </label>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-muted-foreground">Tag Superior</label>
                  <input
                    type="text"
                    value={s.tag || ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSlides((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, tag: val } : item))
                      );
                    }}
                    className="w-full h-8 px-2.5 rounded-lg border border-border bg-card text-xs text-foreground"
                  />
                </div>

                <div className="space-y-1 md:col-span-2">
                  <label className="text-[11px] font-semibold text-muted-foreground">Título do Slide</label>
                  <input
                    type="text"
                    value={s.title}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSlides((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, title: val } : item))
                      );
                    }}
                    className="w-full h-8 px-2.5 rounded-lg border border-border bg-card text-xs text-foreground font-semibold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-muted-foreground">Subtítulo</label>
                  <input
                    type="text"
                    value={s.subtitle || ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSlides((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, subtitle: val } : item
                        )
                      );
                    }}
                    className="w-full h-8 px-2.5 rounded-lg border border-border bg-card text-xs text-foreground"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-muted-foreground">
                    Imagem ou vídeo do slide
                  </label>
                  <div className="flex items-center gap-2">
                    {(s.banner || s.image) ? (
                      <div className="relative w-8 h-8 rounded-lg bg-zinc-900 border border-border overflow-hidden shrink-0">
                        <HeroMedia
                          src={s.banner || s.image || ''}
                          alt="Slide" thumbnail
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="w-8 h-8 rounded-lg bg-slate-200 text-muted-foreground flex items-center justify-center shrink-0">
                        <ImageIcon className="w-4 h-4" />
                      </div>
                    )}

                    <label className="flex-1 h-8 px-2.5 rounded-lg bg-card border border-border hover:border-indigo-500 hover:text-indigo-600 text-foreground text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors shadow-2xs">
                      {uploadingSlideIndex === idx ? (
                        <>
                          <TbLoader2 className="w-3.5 h-3.5 animate-spin text-indigo-600" />
                          <span>Enviando...</span>
                        </>
                      ) : (
                        <>
                          <TbUpload className="w-3.5 h-3.5 text-muted-foreground" />
                          <span>{(s.banner || s.image) ? 'Trocar arquivo' : 'Upload Arquivo'}</span>
                        </>
                      )}
                      <input
                        type="file"
                        accept="image/*,video/mp4,video/webm,.mp4,.webm"
                        disabled={uploadingSlideIndex === idx}
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.currentTarget.value = '';
                          if (file) onSlideImageUpload(idx, file);
                        }}
                      />
                    </label>

                    {(s.banner || s.image) && (
                      <button
                        type="button"
                        onClick={() => {
                          setSlides((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, image: '', banner: '' } : item))
                          );
                        }}
                        className="p-1.5 rounded-lg text-muted-foreground hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                        title="Remover arquivo do slide"
                      >
                        <TbTrash className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

