import Image from 'next/image';
import Link from 'next/link';

interface NavbarBrandProps {
  homeHref?: string;
  appearance?: 'light' | 'dark' | 'theme';
}

export function NavbarBrand({ homeHref = '/client/home', appearance = 'theme' }: NavbarBrandProps) {
  return (
    <Link href={homeHref} aria-label="Página inicial" className="inline-flex w-fit shrink-0 items-center">
      <Image
        src="/logo-marca.png"
        width={488}
        height={283}
        alt=""
        className={`h-9 w-auto ${appearance === 'theme' ? 'invert dark:invert-0' : appearance === 'light' ? 'invert' : ''}`}
      />
    </Link>
  );
}
