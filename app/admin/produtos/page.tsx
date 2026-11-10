'use client';

import React, { useState, useEffect, useCallback, useMemo, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  RotateCcw,
  Check,
  AlertCircle,
  Loader2,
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
  deleteProduct,
  getCategories,
  uploadImage,
  uploadImages,
  uploadModels3D,
  Product3DFile,
  CreateProductPayload,
  UpdateProductPayload,
} from '@/lib/api';
import { formatBRL } from '@/lib/currency';
import { generate3DThumbnailBlob, isFormatRenderable3D } from '@/lib/thumbnail-generator';
import { useConfirmDelete } from '@/components/ui/confirm-delete-modal';
import {
  ProdutoSearchBar,
  ProdutoDadosPrincipais,
  ProdutoFotosCard,
  ProdutoMiniaturaCard,
  ProdutoArquivos3DCard,
  ProdutoActionBar,
  ProdutoListaModal,
} from '@/components/admin/produtos';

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
  const [tags, setTags] = useState('3d, digital, asset');

  // Fotos / Imagens
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [imageFrontUrl, setImageFrontUrl] = useState('');
  const [imageBackUrl, setImageBackUrl] = useState('');
  const [imageLeftUrl, setImageLeftUrl] = useState('');
  const [imageRightUrl, setImageRightUrl] = useState('');
  const [uploadingAngle, setUploadingAngle] = useState<'thumb' | 'front' | 'back' | 'left' | 'right' | null>(null);
  const [imageUploadError, setImageUploadError] = useState<string | null>(null);

  // Modelo 3D Digital
  const [model3DUrl, setModel3DUrl] = useState('');
  const [model3DFilename, setModel3DFilename] = useState('');
  const [model3DFormat, setModel3DFormat] = useState('');
  const [model3DFilesize, setModel3DFilesize] = useState<number | null>(null);
  const [model3DFiles, setModel3DFiles] = useState<Product3DFile[]>([]);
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

  // Hook universal de confirmação de exclusão
  const { confirmDelete, ConfirmDeleteDialog } = useConfirmDelete();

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

    let parsed3DFiles: Product3DFile[] = [];
    if (prod.model_3d_files) {
      if (Array.isArray(prod.model_3d_files)) {
        parsed3DFiles = prod.model_3d_files;
      } else if (typeof prod.model_3d_files === 'string') {
        try {
          parsed3DFiles = JSON.parse(prod.model_3d_files);
        } catch {
          parsed3DFiles = [];
        }
      }
    } else if (prod.model_3d_url) {
      parsed3DFiles = [
        {
          url: prod.model_3d_url,
          filename: prod.model_3d_filename || 'modelo_3d',
          format: prod.model_3d_format || '3d',
          filesize: prod.model_3d_filesize || 0,
          is_primary: true,
        },
      ];
    }
    setModel3DFiles(parsed3DFiles);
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
    setTags('3d, digital, asset');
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
    setModel3DFiles([]);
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

  // Renderiza a thumbnail 3D estática a partir do modelo enviado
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

  // Upload de Modelos 3D
  const handleModel3DUpload = async (files: File[]) => {
    if (!files || files.length === 0) return;
    setIsUploading3D(true);
    setModel3DUploadError(null);
    try {
      const uploadedFiles = await uploadModels3D(files);
      const newFiles: Product3DFile[] = uploadedFiles.map((f: Product3DFile, idx: number) => ({
        url: f.url,
        filename: f.filename,
        stored_filename: f.stored_filename,
        format: f.format,
        filesize: f.filesize,
        is_primary: model3DFiles.length === 0 && idx === 0,
      }));

      const updatedList = [...model3DFiles, ...newFiles];
      if (!updatedList.some((f) => f.is_primary) && updatedList.length > 0) {
        updatedList[0].is_primary = true;
      }
      setModel3DFiles(updatedList);

      const primary = updatedList.find((f) => f.is_primary) || updatedList[0];
      if (primary) {
        setModel3DUrl(primary.url);
        setModel3DFilename(primary.filename);
        setModel3DFormat(primary.format);
        setModel3DFilesize(primary.filesize);

        if (isFormatRenderable3D(primary.format)) {
          handleGenerate3DThumbnail(primary.url, primary.format);
        }
      }

      showToast(`${uploadedFiles.length} arquivo(s) 3D adicionado(s) com sucesso!`);
    } catch (err: unknown) {
      const error = err as { message?: string };
      setModel3DUploadError(error.message || 'Falha no upload dos arquivos 3D.');
    } finally {
      setIsUploading3D(false);
    }
  };

  const handleSetPrimary3D = (index: number) => {
    const updated = model3DFiles.map((item, idx) => ({
      ...item,
      is_primary: idx === index,
    }));
    setModel3DFiles(updated);
    const primary = updated[index];
    if (primary) {
      setModel3DUrl(primary.url);
      setModel3DFilename(primary.filename);
      setModel3DFormat(primary.format);
      setModel3DFilesize(primary.filesize);
      if (isFormatRenderable3D(primary.format)) {
        handleGenerate3DThumbnail(primary.url, primary.format);
      }
      showToast(`"${primary.filename}" definido como arquivo 3D principal!`);
    }
  };

  const handleRemove3DFile = (index: number) => {
    const wasPrimary = model3DFiles[index]?.is_primary;
    const updated = model3DFiles.filter((_, idx) => idx !== index);

    if (wasPrimary && updated.length > 0) {
      updated[0].is_primary = true;
      setModel3DUrl(updated[0].url);
      setModel3DFilename(updated[0].filename);
      setModel3DFormat(updated[0].format);
      setModel3DFilesize(updated[0].filesize);
    } else if (updated.length === 0) {
      setModel3DUrl('');
      setModel3DFilename('');
      setModel3DFormat('');
      setModel3DFilesize(null);
      setPreview3DOpen(false);
    }
    setModel3DFiles(updated);
    showToast('Arquivo 3D removido do pacote.');
  };

  /**
   * AÇÃO GRAVAR: Salva um NOVO produto no banco de dados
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
        model_3d_files: model3DFiles.length > 0 ? model3DFiles : null,
        tags: tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      };

      const res = await createProduct(payload);
      const created = res.data;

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
        model_3d_files: model3DFiles.length > 0 ? model3DFiles : null,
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

  /**
   * Exclusão do produto atualmente selecionado no formulário
   */
  const handleDeleteCurrentProduct = () => {
    if (!currentProductId) return;
    confirmDelete({
      title: 'Excluir Produto',
      itemName: title || `Produto #${currentProductId}`,
      itemType: 'Produto',
      itemDetails: (
        <div className="flex items-center gap-2 mt-1">
          <span className="font-mono text-xs bg-slate-100 dark:bg-zinc-800 px-1.5 py-0.5 rounded text-slate-700 dark:text-zinc-300 font-bold">
            Código: #{currentProductId}
          </span>
          <span className="text-xs text-slate-400">•</span>
          <span className="text-xs text-emerald-600 font-bold">
            {formatBRL(parseFloat(price) || 0)}
          </span>
        </div>
      ),
      description:
        'Tem certeza que deseja excluir este produto do estoque e catálogo? Se não houver pedidos vinculados, a exclusão será permanente.',
      confirmText: 'Sim, Excluir Produto',
      onConfirm: async () => {
        const res = await deleteProduct(currentProductId);
        showToast(res.message || `Produto #${currentProductId} excluído com sucesso!`);
        setPopupProducts((prev) => prev.filter((p) => p.item_id !== currentProductId));
        handleResetForm();
      },
    });
  };

  /**
   * Exclusão direta de um item a partir da listagem do pop-up
   */
  const handleDeleteFromPopup = (e: React.MouseEvent, prod: Product) => {
    e.stopPropagation();
    confirmDelete({
      title: 'Excluir Produto',
      itemName: prod.title,
      itemType: 'Produto',
      itemDetails: (
        <div className="flex items-center gap-2 mt-1">
          <span className="font-mono text-xs bg-slate-100 dark:bg-zinc-800 px-1.5 py-0.5 rounded text-slate-700 dark:text-zinc-300 font-bold">
            Código: #{prod.item_id}
          </span>
          <span className="text-xs text-slate-400">•</span>
          <span className="text-xs text-emerald-600 font-bold">
            {formatBRL(prod.price)}
          </span>
        </div>
      ),
      description: `Tem certeza que deseja excluir o produto "${prod.title}"?`,
      confirmText: 'Excluir Produto',
      onConfirm: async () => {
        const res = await deleteProduct(prod.item_id);
        showToast(res.message || `Produto #${prod.item_id} excluído com sucesso!`);
        setPopupProducts((prev) => prev.filter((item) => item.item_id !== prod.item_id));
        if (currentProductId === prod.item_id) {
          handleResetForm();
        }
      },
    });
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

      {/* Cabeçalho da Página com Breadcrumb & Ações */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight flex items-center gap-3">
            <span>Novo produto</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Pesquise por código para alterar ou preencha os dados e anexe modelos 3D para gravar um novo item.
          </p>
        </div>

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

      {/* Barra de Pesquisa por Código + Acesso ao Pop-up */}
      <ProdutoSearchBar
        searchCode={searchCode}
        setSearchCode={setSearchCode}
        isSearching={isSearching}
        searchError={searchError}
        isExistingProduct={isExistingProduct}
        currentProductId={currentProductId}
        currentProductTitle={title}
        onSearch={handleSearchByCode}
        onOpenPopupList={handleOpenPopupList}
        onResetForm={handleResetForm}
      />

      {/* Mensagem Geral de Erro do Formulário */}
      {formError && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm flex items-start gap-2.5 animate-in fade-in duration-200">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div className="flex-1">{formError}</div>
        </div>
      )}

      {/* Formulário Principal: Dividido em Colunas e Componentes */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Coluna 1 & 2: Dados textuais, Preço, Categorização e Fotos */}
        <div className="lg:col-span-2 space-y-6">
          <ProdutoDadosPrincipais
            title={title}
            setTitle={setTitle}
            description={description}
            setDescription={setDescription}
            price={price}
            setPrice={setPrice}
            categoryId={categoryId}
            setCategoryId={setCategoryId}
            categories={categories}
            assetType={assetType}
            setAssetType={setAssetType}
            status={status}
            setStatus={setStatus}
            robloxAssetId={robloxAssetId}
            setRobloxAssetId={setRobloxAssetId}
            tags={tags}
            setTags={setTags}
          />

          <ProdutoFotosCard
            imageFrontUrl={imageFrontUrl}
            imageBackUrl={imageBackUrl}
            imageLeftUrl={imageLeftUrl}
            imageRightUrl={imageRightUrl}
            uploadingAngle={uploadingAngle}
            imageUploadError={imageUploadError}
            onImageUpload={handleImageUpload}
            galleryImages={galleryImages}
            isUploadingGallery={isUploadingGallery}
            onUploadGalleryImages={handleUploadGalleryImages}
            onRemoveGalleryImage={handleRemoveGalleryImage}
          />
        </div>

        {/* Coluna 3: Thumbnail Principal & Arquivo 3D */}
        <div className="space-y-6">
          <ProdutoMiniaturaCard
            thumbnailUrl={thumbnailUrl}
            setThumbnailUrl={setThumbnailUrl}
            uploadingAngle={uploadingAngle}
            onImageUpload={handleImageUpload}
            model3DUrl={model3DUrl}
            isGenerating3DThumb={isGenerating3DThumb}
            onGenerate3DThumbnail={() => handleGenerate3DThumbnail()}
          />

          <ProdutoArquivos3DCard
            model3DFiles={model3DFiles}
            model3DUrl={model3DUrl}
            model3DFilename={model3DFilename}
            model3DFormat={model3DFormat}
            model3DUploadError={model3DUploadError}
            isUploading3D={isUploading3D}
            isGenerating3DThumb={isGenerating3DThumb}
            preview3DOpen={preview3DOpen}
            setPreview3DOpen={setPreview3DOpen}
            onModel3DUpload={handleModel3DUpload}
            onSetPrimary3D={handleSetPrimary3D}
            onRemove3DFile={handleRemove3DFile}
            onGenerate3DThumbnail={handleGenerate3DThumbnail}
          />
        </div>
      </div>

      {/* Barra Inferior Fixa de Ações: Gravar, Alterar e Excluir */}
      <ProdutoActionBar
        isExistingProduct={isExistingProduct}
        currentProductId={currentProductId}
        isSaving={isSaving}
        onGravar={handleGravar}
        onAlterar={handleAlterar}
        onDeleteCurrent={handleDeleteCurrentProduct}
      />

      {/* Pop-up / Modal de Lista de Produtos Cadastrados */}
      <ProdutoListaModal
        isOpen={isPopupListOpen}
        onClose={() => setIsPopupListOpen(false)}
        isLoading={isLoadingPopupList}
        filterText={popupFilterText}
        setFilterText={setPopupFilterText}
        filteredProducts={filteredPopupProducts}
        onSelectProduct={handleSelectFromPopup}
        onDeleteProduct={handleDeleteFromPopup}
      />

      {/* Modal Universal de Confirmação de Exclusão */}
      <ConfirmDeleteDialog />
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
