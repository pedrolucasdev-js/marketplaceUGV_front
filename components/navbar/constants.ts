import { TbLayoutGrid, TbCrown, TbScissors, TbShirt, TbBoxMultiple, TbTool, TbFeather } from 'react-icons/tb';
import type { CategoryItem } from './types';

/**
 * Categorias oficiais com ícones para a barra rápida de navegação
 */
export const CATEGORIES_LIST: CategoryItem[] = [
  { slug: 'all', label: 'Todos os Itens', icon: TbLayoutGrid },
  { slug: 'exclusive', label: 'Exclusivos (1 Licença)', icon: TbCrown },
  { slug: 'hat', label: 'Cabelos & Cabeça', icon: TbScissors },
  { slug: 'accessory', label: 'Acessórios & Asas', icon: TbFeather },
  { slug: 'shirt', label: 'Roupas & Calças', icon: TbShirt },
  { slug: 'gear', label: 'Modelos 3D (.rbxm/.glb)', icon: TbBoxMultiple },
  { slug: 'other', label: 'Scripts & Mapas', icon: TbTool },
];

/**
 * Mensagem exibida na barra de anúncios superior
 */
export const TOP_BAR_ANNOUNCEMENT =
  'Licenças 100% autênticas e verificadas contra cópias • Proteção integral ao comprador';
