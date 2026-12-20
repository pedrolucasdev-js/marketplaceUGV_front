'use client';

import { AdminPageHeader, adminButton } from '@/components/admin/admin-page';
import { ProductVideoFields } from '@/components/product/product-video-fields';

import React, { useState, useEffect, useCallback, useMemo, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { TbRotate2, TbCheck, TbAlertCircle } from 'react-icons/tb';
import { useAuth } from '@/context/auth-context';
import {
  Product,
  Category,
  AssetType,
  ProductStatus,
  listMyProducts,
  getMyProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  getCategories,
  uploadImage,
  uploadImages,
  isProductVideo,
  MAX_PRODUCT_VIDEOS,
  uploadProductVideo,
  uploadModels3D,
  removedFilesMessage,
  Product3DFile,
  CreateProductPayload,
  UpdateProductPayload,
} from '@/lib/api';
import { formatBRL } from '@/lib/currency';
import { canGenerate3DThumbnail, generate3DThumbnailBlob, isFormatRenderable3D } from '@/lib/thumbnail-generator';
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
import { BrandLogo } from '@/components/brand/brand-logo';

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
  const [model3DUploadNotice, setModel3DUploadNotice] = useState<string | null>(null);

  // Galeria de Fotos Adicionais
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [previewVideos, setPreviewVideos] = useState<string[]>([]);
  const [isUploadingVideo, setIsUploadingVideo] = useState(false);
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
          const firstRoot = res.data.find((c) => !c.parent_id && c.status === 'active');
          if (!categoryId && firstRoot) {
            setCategoryId(firstRoot.category_id);
            setAssetType(firstRoot.asset_type as AssetType);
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
    setPreviewVideos(prod.preview_videos ?? []);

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
    const controller = new AbortController();
    const codeParam = searchParams.get('codigo') || searchParams.get('id');
    if (codeParam && codeParam.trim()) {
      setSearchCode(codeParam);
      const numId = parseInt(codeParam, 10);
      if (!isNaN(numId) && numId > 0) {
        getMyProductById(numId, controller.signal)
          .then((res) => {
            if (!controller.signal.aborted && res.data) {
              loadProductIntoForm(res.data);
            }
          })
          .catch(() => { });
      }
    }
    return () => controller.abort();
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

    const firstRoot = categories.find((c) => !c.parent_id && c.status === 'active');
    if (firstRoot) {
      setCategoryId(firstRoot.category_id);
      setAssetType(firstRoot.asset_type as AssetType);
    } else {
      setAssetType('hat');
    }

    setThumbnailUrl('');
    setImageFrontUrl('');
    setImageBackUrl('');
    setImageLeftUrl('');
    setImageRightUrl('');
    setGalleryImages([]);
    setPreviewVideos([]);

    setModel3DUrl('');
    setModel3DFilename('');
    setModel3DFormat('');
    setModel3DFilesize(null);
    setModel3DFiles([]);
    setPreview3DOpen(false);

    showToast('Formulário limpo. Pronto para cadastrar um novo produto!');
  };

  const addProductVideos = async (files: File[]) => {
    if (previewVideos.length + files.length > MAX_PRODUCT_VIDEOS) throw new Error('O produto pode ter até 5 vídeos.');
    for (const file of files) {
      const video = await uploadProductVideo(file);
      setPreviewVideos(previous => [...previous, video.url]);
    }
  };

  const handleUploadGalleryImages = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (!files.length || isUploadingGallery || isUploadingVideo) return;
    const videos = files.filter(isProductVideo);
    const images = files.filter(file => !isProductVideo(file));

    try {
      setIsUploadingGallery(true);
      setImageUploadError(null);
      const results = images.length ? await uploadImages(images) : [];
      const newUrls = results.map((r) => r.url);
      setGalleryImages((prev) => [...prev, ...newUrls]);
      if (!thumbnailUrl && newUrls.length > 0) {
        setThumbnailUrl(newUrls[0]);
      }
      if (!imageFrontUrl && newUrls.length > 0) {
        setImageFrontUrl(newUrls[0]);
      }
      await addProductVideos(videos);
      showToast('Mídia adicionada à galeria.');
    } catch (error) {
      setImageUploadError(error instanceof Error ? error.message : 'Não foi possível enviar a mídia.');
    } finally {
      setIsUploadingGallery(false);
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
          const res = await getMyProductById(numericId);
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
      const products = await listMyProducts({ search: cleanCode });
      const found = products.find(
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
   * Abre a lista de produtos do vendedor autenticado
   */
  const handleOpenPopupList = async () => {
    setIsPopupListOpen(true);
    setIsLoadingPopupList(true);
    try {
      setPopupProducts(await listMyProducts());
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
    if (isProductVideo(file)) {
      if (isUploadingGallery || isUploadingVideo) return;
      setImageUploadError(null);
      setIsUploadingVideo(true);
      try {
        await addProductVideos([file]);
        showToast('Vídeo adicionado à seção Vídeos do produto.');
      } catch (error) {
        setImageUploadError(error instanceof Error ? error.message : 'Não foi possível enviar o vídeo.');
      } finally {
        setIsUploadingVideo(false);
      }
      return;
    }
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
  const handleGenerate3DThumbnail = async (urlToUse?: string, formatToUse?: string, files = model3DFiles) => {
    const targetUrl = urlToUse || model3DUrl;
    const targetFormat = formatToUse || model3DFormat;
    if (!targetUrl) {
      showToast('Nenhum modelo 3D carregado para gerar thumbnail.');
      return;
    }

    try {
      setIsGenerating3DThumb(true);
      setModel3DUploadError(null);
      const blob = await generate3DThumbnailBlob(targetUrl, targetFormat, { files, productId: currentProductId ?? undefined });
      const file = new File([blob], `thumb_3d_${Date.now()}.png`, { type: 'image/png' });
      const res = await uploadImage(file);
      setThumbnailUrl(res.url);
      setImageFrontUrl(current => !current || current === thumbnailUrl ? res.url : current);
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
    setModel3DUploadNotice(null);
    try {
      const uploadedFiles = await uploadModels3D(files, assetType, removed =>
        setModel3DUploadNotice(removedFilesMessage(removed)));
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

      const selected = updatedList.find(file => file.is_primary);
      const primary = selected && (model3DFiles.length || isFormatRenderable3D(selected.format))
        ? selected : updatedList.find(file => isFormatRenderable3D(file.format)) ?? selected;
      if (primary && primary !== selected) {
        setModel3DFiles(updatedList.map(file => ({ ...file, is_primary: file === primary })));
      }
      if (primary) {
        setModel3DUrl(primary.url);
        setModel3DFilename(primary.filename);
        setModel3DFormat(primary.format);
        setModel3DFilesize(primary.filesize);

        if (canGenerate3DThumbnail(primary.format)) {
          handleGenerate3DThumbnail(primary.url, primary.format, updatedList);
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
      if (canGenerate3DThumbnail(primary.format)) {
        handleGenerate3DThumbnail(primary.url, primary.format, updated);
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
    if (isUploadingVideo || isUploadingGallery) return;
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
        preview_videos: previewVideos,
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
    if (isUploadingVideo || isUploadingGallery) return;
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
        preview_videos: previewVideos,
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
          <span className="font-mono text-xs bg-muted dark:bg-zinc-800 px-1.5 py-0.5 rounded text-foreground dark:text-zinc-300 font-semibold">
            Código: #{currentProductId}
          </span>
          <span className="text-xs text-muted-foreground">•</span>
          <span className="text-xs text-emerald-600 font-semibold">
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
          <span className="font-mono text-xs bg-muted dark:bg-zinc-800 px-1.5 py-0.5 rounded text-foreground dark:text-zinc-300 font-semibold">
            Código: #{prod.item_id}
          </span>
          <span className="text-xs text-muted-foreground">•</span>
          <span className="text-xs text-emerald-600 font-semibold">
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
    <div className="mx-auto flex w-full max-w-7xl flex-col space-y-5 px-4 py-6 text-foreground sm:px-6 sm:py-8">
      {/* Toast Flutuante */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom-5 fade-in duration-200">
          <div className="px-4 py-3 rounded-xl bg-white border border-indigo-200 text-indigo-900 text-xs sm:text-sm font-semibold shadow-xl flex items-center gap-2.5">
            <TbCheck className="w-4 h-4 text-emerald-600" />
            <span>{toastMessage}</span>
          </div>
        </div>
      )}

      <AdminPageHeader
        title="Produtos"
        description="Pesquise por código para alterar ou preencha os dados e anexe modelos 3D para gravar um novo item."
        actions={
          <button type="button" onClick={handleResetForm} className={adminButton.secondary}>
            <TbRotate2 aria-hidden="true" className="size-3.5" />
            Limpar / novo produto
          </button>
        }
      />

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
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm flex items-start gap-2.5 animate-in fade-in duration-200">
          <TbAlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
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
            onCategoryCreated={(created) => setCategories((prev) => [...prev, created])}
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
            isUploadingGallery={isUploadingGallery || isUploadingVideo}
            onUploadGalleryImages={handleUploadGalleryImages}
            onRemoveGalleryImage={handleRemoveGalleryImage}
          />
          <ProductVideoFields videos={previewVideos} setVideos={setPreviewVideos} uploading={isUploadingVideo} setUploading={setIsUploadingVideo} disabled={isSaving || isUploadingGallery} />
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
            assetType={assetType}
            model3DFiles={model3DFiles}
            productId={currentProductId ?? undefined}
            model3DUrl={model3DUrl}
            model3DFilename={model3DFilename}
            model3DFormat={model3DFormat}
            model3DUploadError={model3DUploadError}
            model3DUploadNotice={model3DUploadNotice}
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
        isSaving={isSaving || isUploadingVideo || isUploadingGallery}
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
  const { user, isAuthenticated, isLoading } = useAuth();
  if (isLoading || !isAuthenticated || !user?.user_id) return null;

  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-muted-foreground">
          <BrandLogo size={64} />
          <span className="text-xs font-semibold text-muted-foreground">Carregando tela de cadastro...</span>
        </div>
      }
    >
      <CadastroProdutoContent key={user.user_id} />
    </Suspense>
  );
}
