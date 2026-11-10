import {
  ShoppingBag,
  ShieldAlert,
  User,
  Package,
  Tags,
  Boxes,
  Heart,
  ShoppingCart,
  Receipt,
  HelpCircle,
  Sparkles,
  MessageSquare,
  Sliders,
} from 'lucide-react';
import type { SidebarNavItem } from './types';

/**
 * Menu principal para compradores comuns (buyer)
 */
export const buyerNavItems: SidebarNavItem[] = [
  {
    title: 'Marketplace UGC',
    url: '/client/home',
    icon: ShoppingBag,
  },
  {
    title: 'Favoritos',
    url: '/client/favoritos',
    icon: Heart,
  },
  {
    title: 'Meus Pedidos',
    url: '/client/pedidos',
    icon: Receipt,
  },
  {
    title: 'Carrinho de Compras',
    url: '/client/carrinho',
    icon: ShoppingCart,
  },
  {
    title: 'Meu Perfil',
    url: '/client/perfil',
    icon: User,
  },
  {
    title: 'Ajuda & FAQ',
    url: '/faq',
    icon: HelpCircle,
  },
];

/**
 * Menu principal geral para criadores e administradores
 */
export const creatorMainNavItems: SidebarNavItem[] = [
  {
    title: 'Marketplace UGC',
    url: '/client/home',
    icon: ShoppingBag,
    badge: 'Loja',
  },
  {
    title: 'Favoritos',
    url: '/client/favoritos',
    icon: Heart,
  },
  {
    title: 'Meus Pedidos',
    url: '/client/pedidos',
    icon: Receipt,
  },
  {
    title: 'Ajuda & FAQ',
    url: '/faq',
    icon: HelpCircle,
  },
];

/**
 * Menu de gestão e catálogo exclusivo para criadores e administradores
 */
export function getAdminNavItems(isMasterUser: boolean): SidebarNavItem[] {
  return [
    {
      title: 'Painel do Criador',
      url: '/admin/dashboard',
      icon: ShieldAlert,
      badge: 'Gestão',
    },
    {
      title: 'Conversas & Pedidos',
      url: '/admin/conversas',
      icon: MessageSquare,
    },
    {
      title: 'Cadastrar Produto',
      url: '/admin/produtos',
      icon: Package,
    },
    {
      title: 'Estoque & Catálogo',
      url: '/admin/estoque',
      icon: Boxes,
    },
    {
      title: 'Categorias',
      url: '/admin/categorias',
      icon: Tags,
    },
    ...(isMasterUser
      ? [
        {
          title: 'Editar Banner da Loja',
          url: '/admin/hero',
          icon: Sparkles,
        },
        {
          title: 'Taxa plataforma',
          url: '/admin/configuracoes',
          icon: Sliders,
          badge: 'Master',
        },
      ]
      : []),
    {
      title: 'Perfil de Criador',
      url: '/admin/perfil',
      icon: User,
    },
  ];
}
