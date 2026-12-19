'use client';

/* eslint-disable @next/next/no-img-element -- miniaturas vêm de blobs locais do pacote */
import { TbBox } from 'react-icons/tb';
import type { TextureVariant } from '@/lib/texture-variants';

interface TextureVariantPickerProps {
  variants: readonly TextureVariant[];
  /** Variação aplicada; `null` quando a textura original do arquivo está em uso. */
  activeId: string | null;
  /** Mostra a opção de voltar à textura que veio no arquivo do modelo. */
  showOriginal?: boolean;
  disabled?: boolean;
  onSelect: (variant: TextureVariant | null) => void;
}

const swatchClass =
  'relative size-10 shrink-0 cursor-pointer overflow-hidden rounded-lg border bg-zinc-900 transition-colors disabled:cursor-wait disabled:opacity-60';

/** Faixa de miniaturas para trocar a textura do modelo no visualizador 3D. */
export function TextureVariantPicker({ variants, activeId, showOriginal, disabled, onSelect }: TextureVariantPickerProps) {
  const active = variants.find(variant => variant.id === activeId);

  return (
    <div className="rounded-xl border border-zinc-800/80 bg-black/70 p-2 backdrop-blur-md">
      <div className="mb-1.5 flex items-center justify-between gap-2 px-0.5 text-[11px]">
        <span className="font-medium text-zinc-300">Texturas</span>
        <span className="truncate text-zinc-400">{active ? active.label : 'Original'} · {variants.length} opções</span>
      </div>
      <div role="radiogroup" aria-label="Textura do modelo" className="flex gap-1.5 overflow-x-auto pb-0.5">
        {showOriginal && (
          <button
            type="button"
            role="radio"
            aria-checked={activeId === null}
            aria-label="Textura original"
            title="Original"
            disabled={disabled}
            onClick={() => onSelect(null)}
            className={`${swatchClass} grid place-items-center text-zinc-400 ${
              activeId === null ? 'border-[#00a2ff] ring-2 ring-[#00a2ff]/40' : 'border-zinc-700 hover:border-zinc-500'
            }`}
          >
            <TbBox aria-hidden="true" className="size-4" />
          </button>
        )}
        {variants.map(variant => {
          const selected = variant.id === activeId;
          return (
            <button
              key={variant.id}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={variant.label}
              title={variant.label}
              disabled={disabled}
              onClick={() => onSelect(variant)}
              className={`${swatchClass} ${
                selected ? 'border-[#00a2ff] ring-2 ring-[#00a2ff]/40' : 'border-zinc-700 hover:border-zinc-500'
              }`}
            >
              <img src={variant.url} alt="" loading="lazy" className="size-full object-cover" />
            </button>
          );
        })}
      </div>
    </div>
  );
}
