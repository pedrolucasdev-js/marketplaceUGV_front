import { AssetType, ProductStatus } from '@/lib/api';

export const ASSET_TYPE_OPTIONS: { value: AssetType; label: string }[] = [
  { value: 'hat', label: 'Chapéu / Headwear' },
  { value: 'shirt', label: 'Camisa / Roupa Superior' },
  { value: 'pants', label: 'Calça / Roupa Inferior' },
  { value: 'accessory', label: 'Acessório (Asas, Costas, Ombro)' },
  { value: 'gear', label: 'Equipamento / Arma / Item Interativo' },
  { value: 'other', label: 'Outro Modelo 3D' },
];

export const STATUS_OPTIONS: { value: ProductStatus; label: string; color: string }[] = [
  { value: 'published', label: 'Publicado (Visível na Loja)', color: 'text-emerald-700' },
  { value: 'sold', label: 'Indisponível (Vendido)', color: 'text-rose-700' },
  { value: 'reserved', label: 'Reservado para pagamento', color: 'text-amber-700' },
  { value: 'draft', label: 'Rascunho (Apenas Interno)', color: 'text-slate-600' },
  { value: 'pending_review', label: 'Pendente de Revisão', color: 'text-amber-700' },
  { value: 'archived', label: 'Arquivado', color: 'text-rose-700' },
];

