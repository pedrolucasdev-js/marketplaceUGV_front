'use client';

import React from 'react';

interface HeroTabContentProps {
  tag: string;
  setTag: (val: string) => void;
  badge: string;
  setBadge: (val: string) => void;
  title: string;
  setTitle: (val: string) => void;
  subtitle: string;
  setSubtitle: (val: string) => void;
}

export function HeroTabContent({
  tag,
  setTag,
  badge,
  setBadge,
  title,
  setTitle,
  subtitle,
  setSubtitle,
}: HeroTabContentProps) {
  return (
    <div className="space-y-5 animate-in fade-in">
      <div>
        <h3 className="text-sm font-semibold text-foreground">
          Conteúdo Textual e Destaques
        </h3>
        <p className="text-xs text-muted-foreground">
          Edite os títulos, etiquetas e descrições exibidos para os visitantes da loja.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-foreground">
            Etiqueta Superior (Pill Tag)
          </label>
          <input
            type="text"
            value={tag}
            onChange={(e) => setTag(e.target.value)}
            placeholder="Ex: PRODUTOS EXCLUSIVOS, LANÇAMENTOS"
            className="w-full h-10 px-3.5 rounded-lg border border-border text-xs text-foreground placeholder-slate-400 outline-none focus:border-ring focus:ring-1 focus:ring-indigo-600"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-foreground">
            Badge Flutuante da Imagem
          </label>
          <input
            type="text"
            value={badge}
            onChange={(e) => setBadge(e.target.value)}
            placeholder="Ex: Apenas 1 licença, Edição Limitada"
            className="w-full h-10 px-3.5 rounded-lg border border-border text-xs text-foreground placeholder-slate-400 outline-none focus:border-ring focus:ring-1 focus:ring-indigo-600"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-foreground">
          Título Principal (Headline)
        </label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Ex: Compre itens únicos para publicar no seu projeto."
          className="w-full h-10 px-3.5 rounded-lg border border-border text-xs text-foreground placeholder-slate-400 outline-none focus:border-ring focus:ring-1 focus:ring-indigo-600 font-semibold"
        />
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-foreground">
          Subtítulo / Descrição Detalhada
        </label>
        <textarea
          rows={3}
          value={subtitle}
          onChange={(e) => setSubtitle(e.target.value)}
          placeholder="Descreva o catálogo, benefícios e exclusividade dos modelos 3D..."
          className="w-full p-3.5 rounded-xl border border-border text-xs text-foreground placeholder-slate-400 outline-none focus:border-ring focus:ring-1 focus:ring-indigo-600 resize-none leading-relaxed"
        />
      </div>
    </div>
  );
}

