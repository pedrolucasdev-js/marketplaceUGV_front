'use client';

import React from 'react';

interface HeroTabButtonsProps {
  buttonText: string;
  setButtonText: (val: string) => void;
  buttonLink: string;
  setButtonLink: (val: string) => void;
  showSecondaryButton: boolean;
  setShowSecondaryButton: (val: boolean) => void;
  secondaryText: string;
  setSecondaryText: (val: string) => void;
  secondaryLink: string;
  setSecondaryLink: (val: string) => void;
}

export function HeroTabButtons({
  buttonText,
  setButtonText,
  buttonLink,
  setButtonLink,
  showSecondaryButton,
  setShowSecondaryButton,
  secondaryText,
  setSecondaryText,
  secondaryLink,
  setSecondaryLink,
}: HeroTabButtonsProps) {
  return (
    <div className="space-y-6 animate-in fade-in">
      <div>
        <h3 className="text-sm font-bold text-slate-900">
          Botões de Ação e Conversão (CTAs)
        </h3>
        <p className="text-xs text-slate-500">
          Configure os botões para direcionar os visitantes para coleções ou categorias.
        </p>
      </div>

      {/* Botão Principal */}
      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
        <span className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-blue-600" />
          Botão Principal (Destaque Primário)
        </span>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">Texto do Botão</label>
            <input
              type="text"
              value={buttonText}
              onChange={(e) => setButtonText(e.target.value)}
              placeholder="Ex: Ver exclusivos"
              className="w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 outline-none focus:border-indigo-600"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">Link de Destino</label>
            <input
              type="text"
              value={buttonLink}
              onChange={(e) => setButtonLink(e.target.value)}
              placeholder="Ex: /client/produtos_view"
              className="w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 outline-none focus:border-indigo-600"
            />
          </div>
        </div>
      </div>

      {/* Botão Secundário */}
      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-slate-400" />
            Botão Secundário (Opcional)
          </span>
          <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-600">
            <input
              type="checkbox"
              checked={showSecondaryButton}
              onChange={(e) => setShowSecondaryButton(e.target.checked)}
              className="w-4 h-4 rounded text-indigo-600 accent-indigo-600 cursor-pointer"
            />
            <span>Habilitar</span>
          </label>
        </div>

        {showSecondaryButton && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">Texto do Botão</label>
              <input
                type="text"
                value={secondaryText}
                onChange={(e) => setSecondaryText(e.target.value)}
                placeholder="Ex: Explorar Mercado UGC"
                className="w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 outline-none focus:border-indigo-600"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">Link de Destino</label>
              <input
                type="text"
                value={secondaryLink}
                onChange={(e) => setSecondaryLink(e.target.value)}
                placeholder="Ex: /faq ou /client/home"
                className="w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 outline-none focus:border-indigo-600"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

