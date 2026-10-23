'use client';

import React, { useState, useEffect, useCallback, useMemo, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Search,
  Save,
  Edit3,
  RotateCcw,
  Boxes,
  Plus,
  X,
  Check,
  Image as ImageIcon,
  Box,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Sparkles,
  ArrowLeft,
  ExternalLink,
  Layers,
  Tag,
  DollarSign,
  FileCode2,
  Trash2,
  UploadCloud,
  ChevronRight,
  Eye,
} from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import {
  Product,
  Category,
  AssetType,
  ProductStatus,
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  getCategories,
  uploadImage,
  uploadImages,
  uploadModel3D,
  resolveFileUrl,
  CreateProductPayload,
  UpdateProductPayload,
} from '@/lib/api';
import { formatBRL, formatRobux, brlToRobux } from '@/lib/currency';
import { Product3DViewer } from '@/components/product/product-3d-viewer';
import { generate3DThumbnailBlob, isFormatRenderable3D } from '@/lib/thumbnail-generator';

const ASSET_TYPE_OPTIONS: { value: AssetType; label: string }[] = [
  { value: 'hat', label: 'Chapéu / Headwear' },
  { value: 'shirt', label: 'Camisa / Roupa Superior' },
  { value: 'pants', label: 'Calça / Roupa Inferior' },
  { value: 'accessory', label: 'Acessório (Asas, Costas, Ombro)' },
  { value: 'gear', label: 'Equipamento / Arma / Item Interativo' },
  { value: 'other', label: 'Outro Modelo 3D' },
];

const STATUS_OPTIONS: { value: ProductStatus; label: string; color: string }[] = [
  { value: 'published', label: 'Publicado (Visível na Loja)', color: 'text-emerald-700' },
  { value: 'draft', label: 'Rascunho (Apenas Interno)', color: 'text-slate-600' },
  { value: 'pending_review', label: 'Pendente de Revisão', color: 'text-amber-700' },
  { value: 'archived', label: 'Arquivado', color: 'text-rose-700' },
];

function CadastroProdutoContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();

  // Categorias disponíveis
  const [categories, setCategories] = useState<Category[]>([]);

  // Estado de produto existente vs novo
  const [isExistingProduct, setIsExistingProduct] = useState<boolean>(false);
  const [currentProductId, setCurrentProductId] = useState<number | null>(null);

  // Barra de Pesquisa por Código
  const [searchCode, setSearchCode] = useState<string>('');
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  // Pop-up / Modal de Lista de Produtos Cadastrados
  const [isPopupListOpen, setIsPopupListOpen] = useState<boolean>(false);
  const [popupProducts, setPopupProducts] = useState<Product[]>([]);
  const [isLoadingPopupList, setIsLoadingPopupList] = useState<boolean>(false);
  const [popupFilterText, setPopupFilterText] = useState<string>('');

  // Estados dos Campos do Formulário
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('100');
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [assetType, setAssetType] = useState<AssetType>('hat');
  const [status, setStatus] = useState<ProductStatus>('published');
  const [robloxAssetId, setRobloxAssetId] = useState('');
  const [tags, setTags] = useState('roblox, ugc, 3d');

  // Fotos / Imagens
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [imageFrontUrl, setImageFrontUrl] = useState('');
  const [imageBackUrl, setImageBackUrl] = useState('');
  const [imageLeftUrl, setImageLeftUrl] = useState('');
  const [imageRightUrl, setImageRightUrl] = useState('');
  const [uploadingAngle, setUploadingAngle] = useState<'thumb' | 'front' | 'back' | 'left' | 'right' | null>(null);
  const [imageUploadError, setImageUploadError] = useState<string | null>(null);

  // Modelo 3D Roblox
  const [model3DUrl, setModel3DUrl] = useState('');
  const [model3DFilename, setModel3DFilename] = useState('');
  const [model3DFormat, setModel3DFormat] = useState('');
  const [model3DFilesize, setModel3DFilesize] = useState<number | null>(null);
  const [isUploading3D, setIsUploading3D] = useState(false);
  const [isGenerating3DThumb, setIsGenerating3DThumb] = useState(false);
  const [model3DUploadError, setModel3DUploadError] = useState<string | null>(null);

  // Galeria de Fotos Adicionais
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [isUploadingGallery, setIsUploadingGallery] = useState(false);
  const [preview3DOpen, setPreview3DOpen] = useState(false);

  // Estados de submissão e feedback
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Carrega as categorias do banco
  useEffect(() => {
    getCategories()
      .then((res) => {
        if (res.data && res.data.length > 0) {
          setCategories(res.data);
          if (!categoryId) {
            setCategoryId(res.data[0].category_id);
            setAssetType(res.data[0].asset_type as AssetType);
          }
        }
      })
      .catch(() => { });
  }, [categoryId]);

  /**
   * Preenche todos os campos do formulário com um produto existente
   */
  const loadProductIntoForm = useCallback((prod: Product) => {
    setIsExistingProduct(true);
    setCurrentProductId(prod.item_id);
    setSearchCode(String(prod.item_id));
    setSearchError(null);
    setFormError(null);

    setTitle(prod.title || '');
    setDescription(prod.description || '');
    setPrice(String(prod.price || 0));
    setCategoryId(prod.category_id || null);
    setAssetType((prod.asset_type as AssetType) || 'hat');
    setStatus((prod.status as ProductStatus) || 'published');
    setRobloxAssetId(prod.roblox_asset_id || '');
    setTags(
      Array.isArray(prod.tags)
        ? prod.tags.join(', ')
        : typeof prod.tags === 'string'
          ? prod.tags
          : ''
    );

    setThumbnailUrl(prod.thumbnail_url || prod.image_front_url || '');
    setImageFrontUrl(prod.image_front_url || prod.thumbnail_url || '');
    setImageBackUrl(prod.image_back_url || '');
    setImageLeftUrl(prod.image_left_url || '');
    setImageRightUrl(prod.image_right_url || '');

    const initialGallery = Array.isArray(prod.preview_images)
      ? prod.preview_images
      : typeof prod.preview_images === 'string'
      ? (() => {
          try {
            return JSON.parse(prod.preview_images);
          } catch {
            return [];
          }
        })()
      : [];
    setGalleryImages(initialGallery);

    setModel3DUrl(prod.model_3d_url || '');
    setModel3DFilename(prod.model_3d_filename || '');
    setModel3DFormat(prod.model_3d_format || '');
    setModel3DFilesize(prod.model_3d_filesize || null);
    setPreview3DOpen(false);
  }, []);

  // Auto-carrega se vier com ?codigo= ou ?id= na URL
  useEffect(() => {
    const codeParam = searchParams.get('codigo') || searchParams.get('id');
    if (codeParam && codeParam.trim()) {
      setSearchCode(codeParam);
      const numId = parseInt(codeParam, 10);
      if (!isNaN(numId) && numId > 0) {
        getProductById(numId)
          .then((res) => {
            if (res && res.data) {
              loadProductIntoForm(res.data);
            }
          })
          .catch(() => { });
      }
    }
  }, [searchParams, loadProductIntoForm]);

  /**
   * Limpa o formulário e prepara para gravar um novo produto
   */
  const handleResetForm = () => {
    setIsExistingProduct(false);
    setCurrentProductId(null);
    setSearchCode('');
    setSearchError(null);
    setFormError(null);

    setTitle('');
    setDescription('');
    setPrice('100');
    setRobloxAssetId('');
    setTags('roblox, ugc, 3d');
    setStatus('published');

    if (categories.length > 0) {
      setCategoryId(categories[0].category_id);
      setAssetType(categories[0].asset_type as AssetType);
    } else {
      setAssetType('hat');
    }

    setThumbnailUrl('');
    setImageFrontUrl('');
    setImageBackUrl('');
    setImageLeftUrl('');
    setImageRightUrl('');
    setGalleryImages([]);

    setModel3DUrl('');
    setModel3DFilename('');
    setModel3DFormat('');
    setModel3DFilesize(null);
    setPreview3DOpen(false);

    showToast('Formulário limpo. Pronto para cadastrar um novo produto!');
  };

  const handleUploadGalleryImages = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    try {
      setIsUploadingGallery(true);
      const results = await uploadImages(files);
      const newUrls = results.map((r) => r.url);
      setGalleryImages((prev) => [...prev, ...newUrls]);
      if (!thumbnailUrl && newUrls.length > 0) {
        setThumbnailUrl(newUrls[0]);
      }
      if (!imageFrontUrl && newUrls.length > 0) {
        setImageFrontUrl(newUrls[0]);
      }
      showToast(`${newUrls.length} foto(s) adicionada(s) à galeria!`);
    } catch {
      showToast('Erro ao enviar fotos adicionais.');
    } finally {
      setIsUploadingGallery(false);
      e.target.value = '';
    }
  };

  const handleRemoveGalleryImage = (idxToRemove: number) => {
    setGalleryImages((prev) => prev.filter((_, idx) => idx !== idxToRemove));
  };

  /**
   * Pesquisa produto por código / ID
   */
  const handleSearchByCode = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanCode = searchCode.trim();
    if (!cleanCode) {
      setSearchError('Informe o código ou ID numérico do produto.');
      return;
    }

    setIsSearching(true);
    setSearchError(null);

    try {
      const numericId = parseInt(cleanCode, 10);
      if (!isNaN(numericId) && numericId > 0) {
        // Busca direta por ID
        try {
          const res = await getProductById(numericId);
          if (res && res.data) {
            loadProductIntoForm(res.data);
            showToast(`Produto #${res.data.item_id} - "${res.data.title}" carregado com sucesso!`);
            return;
          }
        } catch {
          // Se falhar na busca direta por ID, tenta buscar pelo termo no catálogo
        }
      }

      // Busca por texto/termo de pesquisa
      const listRes = await getProducts({ search: cleanCode, limit: 10 });
      const found = listRes.data?.products?.find(
        (p) =>
          String(p.item_id) === cleanCode ||
          p.roblox_asset_id === cleanCode ||
          p.title.toLowerCase().includes(cleanCode.toLowerCase())
      );

      if (found) {
        loadProductIntoForm(found);
        showToast(`Produto #${found.item_id} - "${found.title}" carregado com sucesso!`);
      } else {
        setSearchError(`Nenhum produto cadastrado com o código "${cleanCode}".`);
      }
    } catch (err: unknown) {
      const error = err as { message?: string };
      setSearchError(error.message || 'Erro ao consultar produto no banco.');
    } finally {
      setIsSearching(false);
    }
  };

  /**
   * Abre o Pop-up com todos os produtos cadastrados
   */
  const handleOpenPopupList = async () => {
    setIsPopupListOpen(true);
    setIsLoadingPopupList(true);
    try {
      const res = await getProducts({ limit: 100 });
      if (res.data?.products) {
        setPopupProducts(res.data.products);
      }
    } catch {
      showToast('Erro ao carregar lista de produtos.');
    } finally {
      setIsLoadingPopupList(false);
    }
  };

  /**
   * Seleciona um produto da lista do Pop-up e carrega na tela
   */
  const handleSelectFromPopup = (prod: Product) => {
    loadProductIntoForm(prod);
    setIsPopupListOpen(false);
    showToast(`Produto #${prod.item_id} selecionado e carregado na tela!`);
  };

  // Produtos filtrados dentro do pop-up
  const filteredPopupProducts = useMemo(() => {
    if (!popupFilterText.trim()) return popupProducts;
    const q = popupFilterText.toLowerCase();
    return popupProducts.filter(
      (p) =>
        String(p.item_id).includes(q) ||
        p.title.toLowerCase().includes(q) ||
        (p.roblox_asset_id && p.roblox_asset_id.includes(q)) ||
        (p.category?.name && p.category.name.toLowerCase().includes(q))
    );
  }, [popupProducts, popupFilterText]);

  // Upload de Imagens
  const handleImageUpload = async (
    file: File,
    angle: 'thumb' | 'front' | 'back' | 'left' | 'right'
  ) => {
    setUploadingAngle(angle);
    setImageUploadError(null);
    try {
      const res = await uploadImage(file);
      const url = res.url;
      if (angle === 'thumb') {
        setThumbnailUrl(url);
        if (!imageFrontUrl) setImageFrontUrl(url);
      } else if (angle === 'front') {
        setImageFrontUrl(url);
        if (!thumbnailUrl) setThumbnailUrl(url);
      } else if (angle === 'back') {
        setImageBackUrl(url);
      } else if (angle === 'left') {
        setImageLeftUrl(url);
      } else if (angle === 'right') {
        setImageRightUrl(url);
      }

      showToast(`Imagem ${angle} enviada com sucesso!`);
    } catch (err: unknown) {
      const error = err as { message?: string };
      setImageUploadError(error.message || 'Falha no upload da imagem.');
    } finally {
      setUploadingAngle(null);
    }
  };

  // Renderiza a thumbnail 3D estática estilo Roblox a partir do modelo enviado
  const handleGenerate3DThumbnail = async (urlToUse?: string, formatToUse?: string) => {
    const targetUrl = urlToUse || model3DUrl;
    const targetFormat = formatToUse || model3DFormat;
    if (!targetUrl) {
      showToast('Nenhum modelo 3D carregado para gerar thumbnail.');
      return;
    }

    try {
      setIsGenerating3DThumb(true);
      setModel3DUploadError(null);
      const blob = await generate3DThumbnailBlob(targetUrl, targetFormat);
      const file = new File([blob], `thumb_3d_${Date.now()}.png`, { type: 'image/png' });
      const res = await uploadImage(file);
      setThumbnailUrl(res.url);
      if (!imageFrontUrl) {
        setImageFrontUrl(res.url);
      }
      showToast('Miniatura 3D gerada e definida como foto principal com sucesso!');
    } catch (err: unknown) {
      const error = err as { message?: string };
      setModel3DUploadError(error.message || 'Falha ao gerar thumbnail 3D.');
    } finally {
      setIsGenerating3DThumb(false);
    }
  };

  // Upload de Modelo 3D Roblox
  const handleModel3DUpload = async (file: File) => {
    setIsUploading3D(true);
    setModel3DUploadError(null);
    try {
      const res = await uploadModel3D(file);
      setModel3DUrl(res.url);
      setModel3DFilename(res.filename);
      setModel3DFormat(res.format);
      setModel3DFilesize(res.filesize);
      showToast(`Modelo 3D "${res.filename}" carregado com sucesso!`);

      // Gera automaticamente a miniatura 3D estilo Roblox
      handleGenerate3DThumbnail(res.url, res.format);
    } catch (err: unknown) {
      const error = err as { message?: string };
      setModel3DUploadError(error.message || 'Falha no upload do arquivo 3D.');
    } finally {
      setIsUploading3D(false);
    }
  };

  /**
   * AÇÃO GRAVAR: Salva um NOVO produto no banco de dados
   * (Apenas habilitado quando o produto NÃO existe/não foi pesquisado)
   */
  const handleGravar = async () => {
    setFormError(null);

    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setFormError('O título do produto é obrigatório.');
      return;
    }

    const priceNum = parseFloat(price.replace(',', '.'));
    if (isNaN(priceNum) || priceNum < 0) {
      setFormError('Informe um preço numérico válido.');
      return;
    }

    setIsSaving(true);
    try {
      const payload: CreateProductPayload = {
        creator_id: user?.user_id ?? 1,
        category_id: categoryId,
        title: cleanTitle,
        description: description.trim() || null,
        price: priceNum,
        currency: 'BRL',
        asset_type: assetType,
        status,
        roblox_asset_id: robloxAssetId.trim() || null,
        thumbnail_url: thumbnailUrl || imageFrontUrl || null,
        image_front_url: imageFrontUrl || thumbnailUrl || null,
        image_back_url: imageBackUrl || null,
        image_left_url: imageLeftUrl || null,
        image_right_url: imageRightUrl || null,
        preview_images: galleryImages.length > 0 ? galleryImages : null,
        model_3d_url: model3DUrl || null,
        model_3d_filename: model3DFilename || null,
        model_3d_format: model3DFormat || null,
        model_3d_filesize: model3DFilesize || null,
        tags: tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      };

      const res = await createProduct(payload);
      const created = res.data;

      // Atualiza para o estado de produto já cadastrado
      loadProductIntoForm(created);
      showToast(`Sucesso! Novo produto cadastrado com código #${created.item_id}!`);
    } catch (err: unknown) {
      const error = err as { message?: string };
      setFormError(error.message || 'Não foi possível gravar o produto no banco.');
    } finally {
      setIsSaving(false);
    }
  };

  /**
   * AÇÃO ALTERAR: Atualiza os dados de um produto que JÁ EXISTE no banco
   * (Apenas habilitado quando o produto foi pesquisado e existe)
   */
  const handleAlterar = async () => {
    setFormError(null);

    if (!currentProductId) {
      setFormError('Nenhum produto selecionado para alteração.');
      return;
    }

    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setFormError('O título do produto é obrigatório.');
      return;
    }

    const priceNum = parseFloat(price.replace(',', '.'));
    if (isNaN(priceNum) || priceNum < 0) {
      setFormError('Informe um preço numérico válido.');
      return;
    }

    setIsSaving(true);
    try {
      const payload: UpdateProductPayload = {
        category_id: categoryId,
        title: cleanTitle,
        description: description.trim() || null,
        price: priceNum,
        currency: 'BRL',
        asset_type: assetType,
        status,
        roblox_asset_id: robloxAssetId.trim() || null,
        thumbnail_url: thumbnailUrl || imageFrontUrl || null,
        image_front_url: imageFrontUrl || thumbnailUrl || null,
        image_back_url: imageBackUrl || null,
        image_left_url: imageLeftUrl || null,
        image_right_url: imageRightUrl || null,
        preview_images: galleryImages,
        model_3d_url: model3DUrl || null,
        model_3d_filename: model3DFilename || null,
        model_3d_format: model3DFormat || null,
        model_3d_filesize: model3DFilesize || null,
        tags: tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      };

      const res = await updateProduct(currentProductId, payload);
      const updated = res.data;

      loadProductIntoForm(updated);
      showToast(`Produto #${updated.item_id} ("${updated.title}") alterado com sucesso!`);
    } catch (err: unknown) {
      const error = err as { message?: string };
      setFormError(error.message || 'Erro ao alterar dados do produto.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col p-4 sm:p-8 space-y-6 font-sans antialiased">
      {/* Toast Flutuante */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom-5 fade-in duration-200">
          <div className="px-4 py-3 rounded-xl bg-white border border-indigo-200 text-indigo-900 text-xs sm:text-sm font-semibold shadow-xl flex items-center gap-2.5">
            <Check className="w-4 h-4 text-emerald-600" />
            <span>{toastMessage}</span>
          </div>
        </div>
      )}

      {/* Cabeçalho da Página com Breadcrumb & Status */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">

        <div className="space-y-1">

          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight flex items-center gap-3">
            <span>Novo produto</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Pesquise por código para alterar ou preencha os dados e anexe modelos 3D para gravar um novo item.
          </p>
        </div>

        {/* Botão para Iniciar Novo / Limpar */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleResetForm}
            className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer shadow-xs"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-400" />
            <span>Limpar / Novo Produto</span>
          </button>


        </div>
      </div>

      {/* =========================================================================
       * SEÇÃO SUPERIOR: BARRA DE PESQUISA POR CÓDIGO + BOTÃO DO POP-UP
       * ========================================================================= */}
      <div className="p-5 sm:p-6 rounded-2xl border border-indigo-100 bg-white shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
          {/* Formulário de Busca por Código */}
          <form
            onSubmit={handleSearchByCode}
            className="flex-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
          >
            <div className="relative flex-1">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Search className="w-4 h-4 text-indigo-600" />
              </div>
              <input
                type="text"
                value={searchCode}
                onChange={(e) => setSearchCode(e.target.value)}
                placeholder="Pesquisar por Código ou ID do Produto (ex: 1, 15, Sword...)"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 text-xs sm:text-sm focus:outline-none focus:border-indigo-500 focus:bg-white transition-all font-mono"
              />
            </div>

            <button
              type="submit"
              disabled={isSearching}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer disabled:opacity-60 shrink-0"
            >
              {isSearching ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Buscando...</span>
                </>
              ) : (
                <>
                  <Search className="w-4 h-4" />
                  <span>Pesquisar Código</span>
                </>
              )}
            </button>
          </form>

          {/* Botão de Pop-up: Selecionar da Lista de Produtos */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={handleOpenPopupList}
              className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-violet-50 hover:bg-violet-100 border border-violet-200 text-violet-700 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer"
              title="Abre um pop-up com a lista de todos os produtos para carregar"
            >
              <Boxes className="w-4 h-4 text-violet-600" />
              <span>Ver Lista de Produtos Cadastrados (Pop-up)</span>
            </button>
          </div>
        </div>

        {/* Mensagem de Erro na Busca por Código */}
        {searchError && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2 animate-in fade-in duration-150">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{searchError}</span>
          </div>
        )}

        {/* Informação do Produto Carregado */}
        {isExistingProduct && currentProductId && (
          <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-xs flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
              <span>
                Produto existente carregado: <strong>#{currentProductId} - {title}</strong>. O botão <strong>Gravar</strong> está desabilitado e o botão <strong>Alterar</strong> está liberado.
              </span>
            </div>
            <button
              type="button"
              onClick={handleResetForm}
              className="text-xs text-blue-600 underline hover:text-blue-800 cursor-pointer shrink-0 font-medium"
            >
              Criar Novo Produto
            </button>
          </div>
        )}
      </div>

      {/* Mensagem Geral de Erro do Formulário */}
      {formError && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm flex items-start gap-2.5 animate-in fade-in duration-200">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div className="flex-1">{formError}</div>
        </div>
      )}

      {/* =========================================================================
       * FORMULÁRIO PRINCIPAL DE DADOS DO PRODUTO
       * ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Coluna 1 & 2: Dados textuais, Preço e Categorização */}
        <div className="lg:col-span-2 space-y-6">
          {/* Card: Informações Básicas */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100 text-sm font-bold text-slate-900">
              <Layers className="w-4 h-4 text-indigo-600" />
              <span>Dados Principais do Produto</span>
            </div>

            {/* Título */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                Título do Produto *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: Valkyrie Helm Dark Edition"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:border-indigo-500 focus:bg-white transition-all"
              />
            </div>

            {/* Descrição */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                Descrição Detalhada
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Descreva detalhes, vértices, materiais, rigging e instruções para uso no Roblox..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:border-indigo-500 focus:bg-white transition-all resize-y"
              />
            </div>

            {/* Grid: Preço, Categoria e Tipo */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
              {/* Preço em Reais (R$) com Conversão em Tempo Real */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                  Preço em Reais (R$) *
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-emerald-600 text-xs font-bold">
                    R$
                  </div>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="100.00"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:border-indigo-500 focus:bg-white transition-all font-mono"
                  />
                </div>
                {/* Badge de Conversão de Moeda em Tempo Real */}
                <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-slate-500 font-medium">
                  <span className="text-indigo-600 font-bold">
                    ≈ {formatRobux(brlToRobux(price))}
                  </span>
                  <span className="text-slate-400">(Taxa: R$ 1,00 = 20 Robux)</span>
                </div>
              </div>

              {/* Categoria */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                  Categoria
                </label>
                <select
                  value={categoryId ?? ''}
                  onChange={(e) => {
                    const id = e.target.value ? Number(e.target.value) : null;
                    setCategoryId(id);
                    const found = categories.find((c) => c.category_id === id);
                    if (found) setAssetType(found.asset_type as AssetType);
                  }}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-indigo-500 focus:bg-white transition-all cursor-pointer"
                >
                  <option value="">Selecione uma categoria</option>
                  {categories.map((c) => (
                    <option key={c.category_id} value={c.category_id}>
                      {c.name} ({c.asset_type})
                    </option>
                  ))}
                </select>
              </div>

              {/* Tipo de Asset */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                  Tipo de Item
                </label>
                <select
                  value={assetType}
                  onChange={(e) => setAssetType(e.target.value as AssetType)}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-indigo-500 focus:bg-white transition-all cursor-pointer"
                >
                  {ASSET_TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Status e Roblox Asset ID */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                  Status de Publicação
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ProductStatus)}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-indigo-500 focus:bg-white transition-all cursor-pointer"
                >
                  {STATUS_OPTIONS.map((st) => (
                    <option key={st.value} value={st.value}>
                      {st.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                  Roblox Asset ID <span className="text-slate-400 lowercase font-normal">(opcional)</span>
                </label>
                <input
                  type="text"
                  value={robloxAssetId}
                  onChange={(e) => setRobloxAssetId(e.target.value.replace(/[^0-9]/g, ''))}
                  placeholder="Ex: 1029384756"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:border-indigo-500 focus:bg-white transition-all font-mono"
                />
              </div>
            </div>

            {/* Tags */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                Tags UGC <span className="text-slate-400 lowercase font-normal">(separadas por vírgula)</span>
              </label>
              <input
                type="text"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="anime, sword, dark, wings, neon, hat"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:border-indigo-500 focus:bg-white transition-all"
              />
            </div>
          </div>

          {/* Card: Upload e Visualização das Fotos em Múltiplos Ângulos */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <ImageIcon className="w-4 h-4 text-violet-600" />
                <span>Fotos Multi-Ângulo (Catálogo 3D)</span>
              </div>
              <span className="text-[11px] text-slate-400">Suporta PNG, JPG, WebP</span>
            </div>

            {imageUploadError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                <span>{imageUploadError}</span>
              </div>
            )}

            {/* Grid dos 4 Ângulos */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: 'Frente', url: imageFrontUrl, angle: 'front' as const },
                { label: 'Costas', url: imageBackUrl, angle: 'back' as const },
                { label: 'Lado Esq.', url: imageLeftUrl, angle: 'left' as const },
                { label: 'Lado Dir.', url: imageRightUrl, angle: 'right' as const },
              ].map((item) => (
                <div
                  key={item.angle}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-col items-center gap-2 text-center shadow-xs"
                >
                  <span className="text-[11px] font-semibold text-slate-600 uppercase tracking-wider">
                    {item.label}
                  </span>
                  <div className="w-full h-24 rounded-lg bg-white border border-slate-200 flex items-center justify-center overflow-hidden relative group">
                    {item.url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={resolveFileUrl(item.url)}
                        alt={item.label}
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <ImageIcon className="w-6 h-6 text-slate-300" />
                    )}

                    {uploadingAngle === item.angle && (
                      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center">
                        <Loader2 className="w-5 h-5 text-white animate-spin" />
                      </div>
                    )}
                  </div>

                  <label className="w-full py-1.5 px-2 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-semibold text-center cursor-pointer transition-colors shadow-xs">
                    <span>{item.url ? 'Trocar' : 'Upload'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleImageUpload(file, item.angle);
                      }}
                    />
                  </label>
                </div>
              ))}
            </div>

            {/* Seção de Fotos Adicionais da Galeria */}
            <div className="pt-3 border-t border-slate-100 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Fotos Adicionais da Galeria ({galleryImages.length})</span>
                  </span>
                  <p className="text-[10px] text-slate-500">
                    O banco salva todas as fotos adicionais para o cliente navegar na galeria.
                  </p>
                </div>

                <label className="py-1.5 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors shadow-xs">
                  {isUploadingGallery ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Plus className="w-3.5 h-3.5" />
                  )}
                  <span>+ Adicionar Fotos</span>
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    disabled={isUploadingGallery}
                    className="hidden"
                    onChange={handleUploadGalleryImages}
                  />
                </label>
              </div>

              {galleryImages.length > 0 && (
                <div className="flex items-center gap-2.5 overflow-x-auto pb-2 scrollbar-thin">
                  {galleryImages.map((imgUrl, idx) => (
                    <div
                      key={idx}
                      className="relative w-20 h-20 rounded-xl bg-slate-50 border border-slate-200 p-1 flex items-center justify-center shrink-0 group"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={resolveFileUrl(imgUrl)}
                        alt={`Galeria ${idx + 1}`}
                        className="w-full h-full object-contain rounded-lg"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveGalleryImage(idx)}
                        className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center opacity-80 hover:opacity-100 transition-opacity cursor-pointer shadow-xs"
                        title="Remover foto"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Coluna 3: Thumbnail Principal & Arquivo 3D Roblox */}
        <div className="space-y-6">
          {/* Card: Miniatura / Thumbnail Principal */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100 text-sm font-bold text-slate-900">
              <ImageIcon className="w-4 h-4 text-indigo-600" />
              <span>Miniatura Principal</span>
            </div>

            <div className="w-full h-48 rounded-xl bg-slate-50 border border-slate-200 flex flex-col items-center justify-center overflow-hidden relative group">
              {thumbnailUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={resolveFileUrl(thumbnailUrl)}
                  alt="Thumbnail"
                  className="w-full h-full object-contain p-2"
                />
              ) : (
                <div className="flex flex-col items-center gap-2 text-slate-400 text-xs">
                  <ImageIcon className="w-8 h-8 text-slate-300" />
                  <span>Nenhuma foto principal</span>
                </div>
              )}

              {uploadingAngle === 'thumb' && (
                <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center">
                  <Loader2 className="w-6 h-6 text-white animate-spin" />
                </div>
              )}
            </div>

            <div className="flex gap-2">
              <label className="flex-1 py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold text-center cursor-pointer transition-colors shadow-xs">
                <span>Upload Miniatura</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleImageUpload(file, 'thumb');
                  }}
                />
              </label>

              {thumbnailUrl && (
                <button
                  type="button"
                  onClick={() => setThumbnailUrl('')}
                  className="p-2 rounded-xl border border-slate-200 hover:bg-red-50 text-slate-400 hover:text-red-600 transition-colors shadow-xs"
                  title="Remover"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>

            {model3DUrl && (
              <button
                type="button"
                onClick={() => handleGenerate3DThumbnail()}
                disabled={isGenerating3DThumb}
                className="w-full py-2 px-3 rounded-xl bg-violet-50 hover:bg-violet-100 border border-violet-200 text-violet-700 text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {isGenerating3DThumb ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-violet-600" />
                    <span>Gerando Miniatura 3D...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5 text-violet-600" />
                    <span>Gerar Miniatura do Modelo 3D</span>
                  </>
                )}
              </button>
            )}
          </div>

          {/* Card: Arquivo 3D Roblox (.rbxm, .obj, .fbx, .glb) */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Box className="w-4 h-4 text-emerald-600" />
                <span>Arquivo 3D (.glb, .gltf, .obj, .rbxm)</span>
              </div>
              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                Visualização 3D
              </span>
            </div>

            {model3DUploadError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                <span>{model3DUploadError}</span>
              </div>
            )}

            {model3DUrl ? (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Box className="w-4 h-4 text-emerald-600" />
                    <span className="text-xs font-bold text-emerald-800 truncate max-w-[170px]">
                      {model3DFilename || 'modelo_3d'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setModel3DUrl('');
                      setModel3DFilename('');
                      setModel3DFormat('');
                      setModel3DFilesize(null);
                      setPreview3DOpen(false);
                    }}
                    className="p-1 text-slate-400 hover:text-red-600 transition-colors cursor-pointer"
                    title="Remover arquivo 3D"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="text-[11px] text-slate-500 flex items-center justify-between">
                  <span>Formato: {model3DFormat?.toUpperCase() || '3D'}</span>
                  {model3DFilesize && <span>{(model3DFilesize / 1024).toFixed(1)} KB</span>}
                </div>

                {/* Botão para Gerar Miniatura 3D */}
                <button
                  type="button"
                  onClick={() => handleGenerate3DThumbnail()}
                  disabled={isGenerating3DThumb}
                  className="w-full py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {isGenerating3DThumb ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                      <span>Renderizando Foto 3D...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5 text-emerald-200" />
                      <span>Gerar / Atualizar Miniatura 3D</span>
                    </>
                  )}
                </button>

                {/* Botão para abrir visualização 3D */}
                {isFormatRenderable3D(model3DFormat) && (
                  <button
                    type="button"
                    onClick={() => setPreview3DOpen(!preview3DOpen)}
                    className="w-full py-1.5 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>{preview3DOpen ? 'Ocultar Visualizador 3D' : 'Testar Visualização 3D'}</span>
                  </button>
                )}

                {/* Visualizador 3D Embutido */}
                {preview3DOpen && (
                  <div className="rounded-xl overflow-hidden border border-slate-300 shadow-inner">
                    <Product3DViewer
                      modelUrl={model3DUrl}
                      filename={model3DFilename}
                      format={model3DFormat}
                      className="h-64 aspect-auto"
                    />
                  </div>
                )}
              </div>
            ) : (
              <div className="p-4 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 text-center space-y-2">
                <Box className="w-8 h-8 text-slate-400 mx-auto" />
                <p className="text-xs text-slate-500">
                  Envie <strong>.GLB</strong>, <strong>.GLTF</strong> ou <strong>.OBJ</strong> para visualização 3D no navegador ou <strong>.RBXM</strong> para Roblox Studio.
                </p>
              </div>
            )}

            <label className="w-full py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-xs">
              {isUploading3D ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
                  <span>Enviando modelo 3D...</span>
                </>
              ) : (
                <>
                  <UploadCloud className="w-4 h-4 text-emerald-600" />
                  <span>{model3DUrl ? 'Substituir Arquivo 3D' : 'Upload Arquivo 3D'}</span>
                </>
              )}
              <input
                type="file"
                accept=".glb,.gltf,.obj,.fbx,.rbx,.rbxm,.rbxmx,.zip,.blend"
                disabled={isUploading3D}
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleModel3DUpload(file);
                }}
              />
            </label>
          </div>
        </div>
      </div>

      {/* =========================================================================
       * BARRA INFERIOR DE AÇÕES: OS DOIS BOTÕES (GRAVAR E ALTERAR)
       * ========================================================================= */}
      <div className="p-5 rounded-2xl border border-slate-200 bg-white/95 backdrop-blur-md shadow-xl flex flex-col sm:flex-row items-center justify-between gap-4 sticky bottom-4 z-30">
        <div className="flex items-center gap-3">
          <div
            className={`w-3.5 h-3.5 rounded-full ${isExistingProduct ? 'bg-blue-500 animate-pulse' : 'bg-emerald-500 animate-pulse'
              }`}
          />
          <div className="text-xs text-slate-600">
            {isExistingProduct ? (
              <span>
                Modo: <strong className="text-blue-700">Alteração</strong> de Produto Existente (#{currentProductId}).
              </span>
            ) : (
              <span>
                Modo: <strong className="text-emerald-700">Gravação</strong> de Novo Produto.
              </span>
            )}
          </div>
        </div>

        {/* Botões: Gravar e Alterar */}
        <div className="flex items-center gap-3 w-full sm:w-auto">
          {/* Botão 1: GRAVAR (Habilitado quando for NOVO produto / Desabilitado se já pesquisado e existe) */}
          <button
            type="button"
            onClick={handleGravar}
            disabled={isExistingProduct || isSaving}
            className={`flex-1 sm:flex-none px-6 py-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all shadow-sm ${isExistingProduct || isSaving
              ? 'opacity-40 cursor-not-allowed bg-slate-100 text-slate-400 border border-slate-200'
              : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/20 active:scale-98 cursor-pointer'
              }`}
            title={
              isExistingProduct
                ? 'Desabilitado: Este produto já existe no banco. Utilize o botão "Alterar".'
                : 'Grava um novo produto no banco de dados'
            }
          >
            {isSaving && !isExistingProduct ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Gravando...</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Gravar</span>
              </>
            )}
          </button>

          {/* Botão 2: ALTERAR (Habilitado quando produto já existe / Desabilitado se for NOVO produto) */}
          <button
            type="button"
            onClick={handleAlterar}
            disabled={!isExistingProduct || isSaving}
            className={`flex-1 sm:flex-none px-6 py-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all shadow-sm ${!isExistingProduct || isSaving
              ? 'opacity-40 cursor-not-allowed bg-slate-100 text-slate-400 border border-slate-200'
              : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-600/20 active:scale-98 cursor-pointer'
              }`}
            title={
              !isExistingProduct
                ? 'Desabilitado: É um novo produto. Utilize o botão "Gravar".'
                : 'Salva as alterações no produto já cadastrado'
            }
          >
            {isSaving && isExistingProduct ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Alterando...</span>
              </>
            ) : (
              <>
                <Edit3 className="w-4 h-4" />
                <span>Alterar</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* =========================================================================
       * POP-UP / MODAL: LISTA DE PRODUTOS CADASTRADOS PARA SELEÇÃO
       * ========================================================================= */}
      {isPopupListOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="max-w-3xl w-full max-h-[85vh] rounded-3xl border border-slate-200 bg-white flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 text-slate-900">
            {/* Topo do Pop-up */}
            <div className="p-5 border-b border-slate-100 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-violet-50 border border-violet-200 flex items-center justify-center text-violet-600">
                  <Boxes className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Produtos Cadastrados no Banco</h3>
                  <p className="text-xs text-slate-500">
                    Selecione um produto da lista abaixo para carregar todos os dados no formulário.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsPopupListOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Campo de Busca Rápida dentro do Pop-up */}
            <div className="p-4 border-b border-slate-100 bg-slate-50/50 shrink-0">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={popupFilterText}
                  onChange={(e) => setPopupFilterText(e.target.value)}
                  placeholder="Filtrar por código, título ou categoria..."
                  className="w-full pl-9 pr-4 py-2 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            {/* Conteúdo com a Lista de Produtos */}
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {isLoadingPopupList ? (
                <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-500">
                  <Loader2 className="w-7 h-7 animate-spin text-indigo-600" />
                  <span className="text-xs font-semibold">Consultando banco de dados...</span>
                </div>
              ) : filteredPopupProducts.length === 0 ? (
                <div className="py-12 text-center text-slate-400 text-xs">
                  Nenhum produto cadastrado corresponde ao filtro digitado.
                </div>
              ) : (
                filteredPopupProducts.map((p) => (
                  <div
                    key={p.item_id}
                    onClick={() => handleSelectFromPopup(p)}
                    className="p-3 rounded-xl bg-slate-50/70 hover:bg-slate-100/90 border border-slate-200 flex items-center justify-between gap-3 cursor-pointer transition-all group shadow-xs"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {/* Miniatura */}
                      <div className="w-12 h-12 rounded-lg bg-white border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                        {p.thumbnail_url || p.image_front_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={resolveFileUrl(p.thumbnail_url || p.image_front_url)}
                            alt={p.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <ImageIcon className="w-5 h-5 text-slate-400" />
                        )}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono font-bold text-violet-700 bg-violet-50 px-1.5 py-0.5 rounded border border-violet-200">
                            #{p.item_id}
                          </span>
                          <span className="text-sm font-bold text-slate-900 group-hover:text-indigo-600 truncate transition-colors">
                            {p.title}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-2 mt-0.5">
                          <span>{p.category?.name || p.asset_type}</span>
                          <span>•</span>
                          <span className="text-emerald-600 font-bold">
                            {formatBRL(p.price)}
                          </span>
                          <span className="text-slate-400 font-medium">
                            (≈ {formatRobux(brlToRobux(p.price))})
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelectFromPopup(p);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-600 hover:text-white text-indigo-700 border border-indigo-200 text-xs font-semibold transition-all shrink-0 cursor-pointer shadow-xs"
                    >
                      Carregar
                    </button>
                  </div>
                ))
              )}
            </div>

            {/* Rodapé do Pop-up */}
            <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between text-xs text-slate-500 shrink-0">
              <span>{filteredPopupProducts.length} produto(s) listado(s)</span>
              <button
                type="button"
                onClick={() => setIsPopupListOpen(false)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs font-medium cursor-pointer shadow-xs"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CadastroProdutoPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-3 text-slate-500">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
          <span className="text-xs font-semibold text-slate-500">Carregando tela de cadastro...</span>
        </div>
      }
    >
      <CadastroProdutoContent />
    </Suspense>
  );
}
