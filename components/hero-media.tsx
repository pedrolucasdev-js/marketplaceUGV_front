import { resolveFileUrl } from '@/lib/api';

const isHeroVideo = (src: string) => /\.(mp4|webm)(?:[?#]|$)/i.test(src.trim());

interface HeroMediaProps {
  src: string;
  alt: string;
  className: string;
  thumbnail?: boolean;
}

export function HeroMedia({ src, alt, className, thumbnail }: HeroMediaProps) {
  const url = resolveFileUrl(src);

  if (isHeroVideo(src)) {
    return (
      <video
        key={url}
        src={url}
        className={className}
        aria-label={alt}
        autoPlay={!thumbnail}
        loop={!thumbnail}
        muted
        playsInline
        preload="metadata"
      />
    );
  }

  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt={alt} className={className} />;
}

export function HeroBannerMedia({ src, alt }: Pick<HeroMediaProps, 'src' | 'alt'>) {
  return (
    <HeroMedia src={src} alt={alt} className="pointer-events-none absolute inset-0 size-full object-cover object-center" />
  );
}
