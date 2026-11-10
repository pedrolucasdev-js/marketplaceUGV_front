import {
  LayoutGrid,
  Crown,
  Scissors,
  Sparkles,
  Shirt,
  Boxes,
  Wrench,
} from 'lucide-react';
import type { CategoryItem } from './types';

/**
 * Categorias oficiais com ícones para a barra rápida de navegação
 */
export const CATEGORIES_LIST: CategoryItem[] = [
  { slug: 'all', label: 'Todos os Itens', icon: LayoutGrid },
  { slug: 'exclusive', label: 'Exclusivos (1 Licença)', icon: Crown },
  { slug: 'hat', label: 'Cabelos & Cabeça', icon: Scissors },
  { slug: 'accessory', label: 'Acessórios & Asas', icon: Sparkles },
  { slug: 'shirt', label: 'Roupas & Calças', icon: Shirt },
  { slug: 'gear', label: 'Modelos 3D (.rbxm/.glb)', icon: Boxes },
  { slug: 'other', label: 'Scripts & Mapas', icon: Wrench },
];

/**
 * Mensagem exibida na barra de anúncios superior
 */
export const TOP_BAR_ANNOUNCEMENT =
  'Licenças 100% autênticas e verificadas contra cópias • Proteção integral ao comprador';
