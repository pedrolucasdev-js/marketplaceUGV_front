import Image from 'next/image';

/**
 * Logo da marca com a animação de rotação 3D.
 *
 * O arquivo é branco com fundo transparente, então em fundo claro ele é invertido
 * (fica escuro). `tone`:
 *  - 'theme': escuro no tema claro, branco no tema escuro (padrão)
 *  - 'light': sempre escuro (para fundos claros)
 *  - 'dark':  sempre branco (para fundos escuros)
 *
 * Quem prefere menos movimento (prefers-reduced-motion) vê a versão estática.
 */
export type BrandTone = 'theme' | 'light' | 'dark';

const toneClass: Record<BrandTone, string> = {
  theme: 'invert dark:invert-0',
  light: 'invert',
  dark: '',
};

interface BrandLogoProps {
  size?: number;
  tone?: BrandTone;
  className?: string;
  priority?: boolean;
  alt?: string;
}

export function BrandLogo({ size = 40, tone = 'theme', className = '', priority = false, alt = '' }: BrandLogoProps) {
  const common = `${toneClass[tone]} select-none object-contain`;
  return (
    <span className={`relative inline-block shrink-0 ${className}`} style={{ width: size, height: size }}>
      <Image
        src="/brand/logo-animado.gif"
        width={size}
        height={size}
        alt={alt}
        unoptimized
        priority={priority}
        draggable={false}
        className={`${common} h-full w-full motion-reduce:hidden`}
      />
      <Image
        src="/brand/logo-estatico.png"
        width={size}
        height={size}
        alt=""
        aria-hidden="true"
        draggable={false}
        className={`${common} hidden h-full w-full motion-reduce:block`}
      />
    </span>
  );
}

interface BrandLoaderProps {
  label?: string;
  size?: number;
  tone?: BrandTone;
  /** Ocupa a tela inteira (tela de carregamento) em vez de só o bloco. */
  fullScreen?: boolean;
  className?: string;
}

/** Indicador de carregamento com o logo girando. */
export function BrandLoader({ label, size = 72, tone = 'theme', fullScreen = false, className = '' }: BrandLoaderProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center gap-3 ${fullScreen ? 'min-h-screen w-full' : ''} ${className}`}
    >
      <BrandLogo size={size} tone={tone} priority />
      {label ? (
        <span className="text-xs font-semibold tracking-wide">{label}</span>
      ) : (
        <span className="sr-only">Carregando...</span>
      )}
    </div>
  );
}
