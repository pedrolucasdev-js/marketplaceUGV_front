import { BrandLoader } from '@/components/brand/brand-logo';

// Tela de carregamento exibida durante a navegação entre rotas.
export default function Loading() {
  return <BrandLoader size={88} className="min-h-[70vh] w-full text-slate-500 dark:text-zinc-400" />;
}
