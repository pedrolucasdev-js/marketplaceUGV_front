'use client';

import React from 'react';
import {
  Plus,
  Layers,
  Eye,
  Trash2,
  Image as ImageIcon,
  Loader2,
  Upload,
} from 'lucide-react';
import { HeroSlideItem, resolveFileUrl } from '@/lib/api';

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
          <h3 className="text-sm font-bold text-slate-900">
            Gerenciador de Múltiplos Slides
          </h3>
          <p className="text-xs text-slate-500">
            Crie campanhas sazonais (Halloween, Natal, Semana dos Criadores) em carrossel.
          </p>
        </div>

        <button
          type="button"
          onClick={onAddSlide}
          className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 self-start sm:self-auto cursor-pointer transition-all shadow-xs"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Novo Slide</span>
        </button>
      </div>

      {slides.length === 0 ? (
        <div className="p-8 rounded-2xl border-2 border-dashed border-slate-200 text-center space-y-3">
          <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
            <Layers className="w-6 h-6" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-700">Nenhum slide secundário cadastrado</h4>
            <p className="text-[11px] text-slate-400 mt-0.5">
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
              className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-3"
            >
              <div className="flex items-center justify-between border-b border-slate-200/80 pb-2.5">
                <span className="text-xs font-black text-slate-800">
                  Slide #{idx + 1}: {s.tag || 'Destaque'}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onPreviewSlide(s, idx)}
                    className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-slate-700 hover:text-indigo-600 transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    <Eye className="w-3 h-3" />
                    <span>Pré-visualizar</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onRemoveSlide(idx)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                    title="Excluir este slide"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-600">Tag Superior</label>
                  <input
                    type="text"
                    value={s.tag || ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSlides((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, tag: val } : item))
                      );
                    }}
                    className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-800"
                  />
                </div>

                <div className="space-y-1 md:col-span-2">
                  <label className="text-[11px] font-semibold text-slate-600">Título do Slide</label>
                  <input
                    type="text"
                    value={s.title}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSlides((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, title: val } : item))
                      );
                    }}
                    className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-800 font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-600">Subtítulo</label>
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
                    className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-800"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-600">
                    Foto do Slide (Upload de Arquivo)
                  </label>
                  <div className="flex items-center gap-2">
                    {s.image ? (
                      <div className="relative w-8 h-8 rounded-lg bg-zinc-900 border border-slate-200 overflow-hidden shrink-0">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={resolveFileUrl(s.image)}
                          alt="Slide"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="w-8 h-8 rounded-lg bg-slate-200 text-slate-400 flex items-center justify-center shrink-0">
                        <ImageIcon className="w-4 h-4" />
                      </div>
                    )}

                    <label className="flex-1 h-8 px-2.5 rounded-lg bg-white border border-slate-200 hover:border-indigo-500 hover:text-indigo-600 text-slate-700 text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors shadow-2xs">
                      {uploadingSlideIndex === idx ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-600" />
                          <span>Enviando...</span>
                        </>
                      ) : (
                        <>
                          <Upload className="w-3.5 h-3.5 text-slate-500" />
                          <span>{s.image ? 'Trocar Foto' : 'Upload Arquivo'}</span>
                        </>
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadingSlideIndex === idx}
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) onSlideImageUpload(idx, file);
                        }}
                      />
                    </label>

                    {s.image && (
                      <button
                        type="button"
                        onClick={() => {
                          setSlides((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, image: '' } : item))
                          );
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                        title="Remover foto do slide"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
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

