import { TbShoppingBag, TbShieldExclamation, TbUser, TbPackage, TbTags, TbBoxMultiple, TbHeart, TbShoppingCart, TbReceipt, TbHelpCircle, TbMessage, TbAdjustments, TbTrophy, TbHeartHandshake, TbUserCheck, TbTicket, TbWallet, TbBuildingBank, TbLayoutNavbar } from 'react-icons/tb';
import type { SidebarNavItem, SidebarNavSection } from './types';

/**
 * Menu principal para compradores comuns (buyer)
 */
export const buyerNavItems: SidebarNavItem[] = [
  {
    title: 'Marketplace UGC',
    url: '/client/home',
    icon: TbShoppingBag,
  },
  {
    title: 'Favoritos',
    url: '/client/favoritos',
    icon: TbHeart,
  },
  {
    title: 'Meus Pedidos',
    url: '/client/pedidos',
    icon: TbReceipt,
  },
  {
    title: 'Carrinho de Compras',
    url: '/client/carrinho',
    icon: TbShoppingCart,
  },
  {
    title: 'Meu Perfil',
    url: '/client/perfil',
    icon: TbUser,
  },
  {
    title: 'Ajuda & FAQ',
    url: '/faq',
    icon: TbHelpCircle,
  },
];

/**
 * Menu principal geral para criadores e administradores
 */
export const creatorMainNavItems: SidebarNavItem[] = [
  {
    title: 'Marketplace UGC',
    url: '/client/home',
    icon: TbShoppingBag,
  },
  {
    title: 'Meus Pedidos',
    url: '/client/pedidos',
    icon: TbReceipt,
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
      icon: TbShieldExclamation,
    },
    {
      title: 'Carteira & Saques',
      url: '/admin/financeiro',
      icon: TbWallet,
    },
    {
      title: 'Conversas & Pedidos',
      url: '/admin/conversas',
      icon: TbMessage,
    },
    {
      title: 'Cadastrar Produto',
      url: '/admin/produtos',
      icon: TbPackage,
    },
    {
      title: 'Estoque & Catálogo',
      url: '/admin/estoque',
      icon: TbBoxMultiple,
    },
    {
      title: 'Seguidores',
      url: '/admin/seguidores',
      icon: TbUserCheck,
    },
    {
      title: isMasterUser ? 'Categorias' : 'Subcategorias',
      url: '/admin/categorias',
      icon: TbTags,
    },
    ...(isMasterUser
      ? [
        {
          title: 'Editar Banner da Loja',
          url: '/admin/hero',
          icon: TbLayoutNavbar,
        },
        {
          title: 'Cupons de desconto',
          url: '/admin/cupons',
          icon: TbTicket,
          badge: 'Master',
        },
        {
          title: 'Financeiro plataforma',
          url: '/admin/financeiro-plataforma',
          icon: TbBuildingBank,
          badge: 'Master',
        },
        {
          title: 'Taxa plataforma',
          url: '/admin/configuracoes',
          icon: TbAdjustments,
          badge: 'Master',
        },
        {
          title: 'Parceiros',
          url: '/admin/parceiros',
          icon: TbHeartHandshake,
        }
      ]
      : []),
    {
      title: 'Premiações',
      url: '/admin/premiacoes',
      icon: TbTrophy,
    },
    {
      title: 'Perfil',
      url: '/admin/perfil',
      icon: TbUser,
    },
  ];
}

/**
 * Menu do criador/administrador organizado em seções por área do sistema.
 * Itens exclusivos do usuário master ficam agrupados em "Administração".
 */
export function getCreatorNavSections(isMasterUser: boolean): SidebarNavSection[] {
  const sections: SidebarNavSection[] = [
    {
      label: 'Geral',
      items: [
        { title: 'Marketplace', url: '/client/home', icon: TbShoppingBag },
        { title: 'Meus Pedidos', url: '/client/pedidos', icon: TbReceipt },
      ],
    },
    {
      label: 'Vendas',
      items: [
        { title: 'Painel do Criador', url: '/admin/dashboard', icon: TbShieldExclamation },
        { title: 'Conversas & Pedidos', url: '/admin/conversas', icon: TbMessage },
        { title: 'Carteira & Saques', url: '/admin/financeiro', icon: TbWallet },
      ],
    },
    {
      label: 'Catálogo',
      items: [
        { title: 'Cadastrar Produto', url: '/admin/produtos', icon: TbPackage },
        { title: 'Estoque', url: '/admin/estoque', icon: TbBoxMultiple },
        {
          title: isMasterUser ? 'Categorias' : 'Subcategorias',
          url: '/admin/categorias',
          icon: TbTags,
        },
      ],
    },
    {
      label: 'Comunidade',
      items: [
        { title: 'Seguidores', url: '/admin/seguidores', icon: TbUserCheck },
        { title: 'Premiações', url: '/admin/premiacoes', icon: TbTrophy },
      ],
    },
  ];

  if (isMasterUser) {
    sections.push({
      label: 'Administração',
      items: [
        { title: 'Banner da Loja', url: '/admin/hero', icon: TbLayoutNavbar },
        { title: 'Cupons de Desconto', url: '/admin/cupons', icon: TbTicket },
        { title: 'Financeiro', url: '/admin/financeiro-plataforma', icon: TbBuildingBank },
        { title: 'Taxas', url: '/admin/configuracoes', icon: TbAdjustments },
        { title: 'Parceiros', url: '/admin/parceiros', icon: TbHeartHandshake },
      ],
    });
  }

  sections.push({
    label: 'Conta',
    items: [{ title: 'Perfil', url: '/admin/perfil', icon: TbUser }],
  });

  return sections;
}
