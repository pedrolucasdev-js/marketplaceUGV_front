'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ChevronRight,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { Product, getProductById } from '@/lib/api';
import { ProductGallery } from '@/components/product/product-gallery';
import { ProductInfo } from '@/components/product/product-info';
import { ProductActions } from '@/components/product/product-actions';
import { ProductRelated } from '@/components/product/product-related';
import { EditProductModal } from '@/components/product/edit-product-modal';
import { EcommerceNavbar } from '@/components/ecommerce-navbar';


interface ProductDetailPageProps {
  params: Promise<{ id: string }>;
}

export default function ProductDetailPage({ params }: ProductDetailPageProps) {
  const resolvedParams = React.use(params);
  const productId = Number(resolvedParams.id);


  const [product, setProduct] = useState<Product | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [cartCount, setCartCount] = useState(0);
  const [favoriteIds, setFavoriteIds] = useState<number[]>([]);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isConverterOpen, setIsConverterOpen] = useState(false);

  // Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const fetchProduct = useCallback(async () => {
    if (!productId || isNaN(productId)) {
      setErrorMsg('Identificador de produto inválido.');
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setErrorMsg(null);
      const res = await getProductById(productId);
      if (res.data) {
        setProduct(res.data);
      } else {
        setErrorMsg('Produto não encontrado.');
      }
    } catch (err: unknown) {
      const error = err as { message?: string };
      setErrorMsg(error.message || 'Erro ao carregar detalhes do produto.');
    } finally {
      setIsLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    fetchProduct();

    try {
      const savedCart = localStorage.getItem('ugc_user_cart');
      if (savedCart) {
        const parsed = JSON.parse(savedCart);
        if (Array.isArray(parsed)) {
          setCartCount(parsed.reduce((acc, it) => acc + (it.quantity || 1), 0));
        }
      }

      const savedFavs = localStorage.getItem('ugc_favorites_ids');
      if (savedFavs) {
        setFavoriteIds(JSON.parse(savedFavs));
      }
    } catch { }
  }, [fetchProduct]);

  // Alternar favorito
  const toggleFavorite = (targetId: number) => {
    try {
      let updated: number[];
      if (favoriteIds.includes(targetId)) {
        updated = favoriteIds.filter((id) => id !== targetId);
        showToast('Removido dos favoritos.');
      } else {
        updated = [...favoriteIds, targetId];
        showToast('Adicionado aos favoritos!');
      }
      setFavoriteIds(updated);
      localStorage.setItem('ugc_favorites_ids', JSON.stringify(updated));
    } catch { }
  };

  // Adicionar ao carrinho a partir dos itens relacionados
  const handleAddRelatedToCart = (relProduct: Product, e: React.MouseEvent) => {
    e.preventDefault();
    try {
      const currentCart = JSON.parse(
        localStorage.getItem('ugc_user_cart') || '[]'
      );
      const existing = currentCart.findIndex(
        (it: { product: { item_id: number } }) => it.product.item_id === relProduct.item_id
      );
      if (existing >= 0) {
        currentCart[existing].quantity += 1;
      } else {
        currentCart.push({ product: relProduct, quantity: 1 });
      }
      localStorage.setItem('ugc_user_cart', JSON.stringify(currentCart));
      setCartCount(currentCart.reduce((acc: number, it: { quantity?: number }) => acc + (it.quantity || 1), 0));
      showToast(`"${relProduct.title}" adicionado ao carrinho!`);
    } catch {
      showToast('Erro ao adicionar ao carrinho.');
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-white dark:bg-[#111216] flex flex-col items-center justify-center p-6">
        <Loader2 className="w-10 h-10 text-[#00a2ff] animate-spin mb-4" />
        <p className="text-sm font-semibold text-zinc-600 dark:text-zinc-300">
          Carregando produto UGC...
        </p>
      </div>
    );
  }

  if (errorMsg || !product) {
    return (
      <div className="min-h-screen bg-white dark:bg-[#111216] flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 rounded-full bg-red-50 dark:bg-red-950/40 text-red-500 flex items-center justify-center mb-4">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-[#191919] dark:text-white mb-2">
          Produto não encontrado
        </h2>
        <p className="text-sm text-zinc-500 dark:text-zinc-400 max-w-md mb-6">
          {errorMsg || 'Não foi possível encontrar as informações deste item no banco de dados.'}
        </p>
        <Link
          href="/client/produtos_view"
          className="px-5 py-2.5 rounded-xl bg-[#00a2ff] hover:bg-[#008fe6] text-white text-xs font-bold transition-colors flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Voltar ao Catálogo</span>
        </Link>
      </div>
    );
  }

  const isFavorite = favoriteIds.includes(product.item_id);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#08090d] text-slate-900 dark:text-zinc-100 antialiased transition-colors duration-200">
      {/* Toast Feedback */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 dark:bg-zinc-800 text-white text-xs font-semibold px-4 py-3 rounded-xl shadow-2xl border border-slate-700 flex items-center gap-2 animate-in fade-in slide-in-from-bottom-3 duration-200">
          <div className="w-2 h-2 rounded-full bg-[#00a2ff]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Modern E-Commerce Navbar */}
      <EcommerceNavbar hideSubnav={true} />

      {/* Breadcrumb Bar */}
      <div className="w-full bg-white dark:bg-[#12141c] border-b border-slate-200 dark:border-zinc-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-12 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <Link
              href="/client/home"
              className="text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white flex items-center gap-1.5 font-medium transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Mercado</span>
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-300 dark:text-zinc-700" />
            <span className="capitalize text-slate-500 dark:text-zinc-400">{product.asset_type}</span>
            <ChevronRight className="w-3.5 h-3.5 text-slate-300 dark:text-zinc-700" />
            <span className="font-semibold text-slate-900 dark:text-white truncate max-w-[240px]">
              {product.title}
            </span>
          </div>
        </div>
      </div>

      {/* Conteúdo Principal da Single Product Page */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-12">
        {/* Grid 2 Colunas: Galeria à esquerda, Informações e Ações à direita */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-12 items-start">
          {/* Galeria de Fotos em Múltiplos Ângulos & 3D */}
          <div className="lg:col-span-6">
            <ProductGallery product={product} />
          </div>

          {/* Informações do Produto & Botões de Ação */}
          <div className="lg:col-span-6 space-y-6">
            <ProductInfo
              product={product}
              onOpenConverter={() => setIsConverterOpen(true)}
            />

            <ProductActions
              product={product}
              isFavorite={isFavorite}
              onToggleFavorite={() => toggleFavorite(product.item_id)}
              onEditProduct={() => setIsEditModalOpen(true)}
              onShowToast={showToast}
              onCartUpdated={(count) => setCartCount(count)}
            />
          </div>
        </div>

        {/* Grade de Produtos Relacionados */}
        <ProductRelated
          currentProductId={product.item_id}
          assetType={product.asset_type}
          creatorId={product.creator_id}
          favoriteIds={favoriteIds}
          onToggleFavorite={(id) => toggleFavorite(id)}
          onAddToCart={handleAddRelatedToCart}
        />
      </main>

      {/* Modal de Edição (Se o usuário for Criador ou Admin) */}
      {isEditModalOpen && (
        <EditProductModal
          product={product}
          onClose={() => setIsEditModalOpen(false)}
          onSuccess={() => {
            setIsEditModalOpen(false);
            showToast('Produto atualizado com sucesso!');
            fetchProduct();
          }}
        />
      )}

    </div>
  );
}
