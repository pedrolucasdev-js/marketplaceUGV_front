import Link from 'next/link';
import { BrandLogo } from '@/components/brand/brand-logo';

interface NavbarBrandProps {
  homeHref?: string;
  appearance?: 'light' | 'dark' | 'theme';
}

export function NavbarBrand({ homeHref = '/client/home', appearance = 'theme' }: NavbarBrandProps) {
  return (
    <Link href={homeHref} aria-label="Página inicial" className="inline-flex w-fit shrink-0 items-center">
      <BrandLogo size={44} tone={appearance} priority className="-my-1" />
    </Link>
  );
}
