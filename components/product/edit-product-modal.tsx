'use client';

import { PriceFeeSummary } from '@/components/product/price-fee-summary';
import { ProductVideoFields } from '@/components/product/product-video-fields';

import React, { useState, useRef } from 'react';
import { formatsFor, getUgcCategory, ugcCategories, ugcRequirements } from '@/lib/ugc-policy';
import { TbX, TbCheck, TbLoader2, TbUpload, TbPhoto as ImageIcon, TbBox, TbTrash, TbPlus, TbEye, TbAlertCircle, TbCamera, TbFileZip, TbFolderDown, TbStack2 } from 'react-icons/tb';
import {
  Product,
  AssetType,
  ProductStatus,
  updateProduct,
  UpdateProductPayload,
  uploadImage,
  uploadImages,
  uploadModels3D,
  removedFilesMessage,
  Product3DFile,
  resolveFileUrl,
} from '@/lib/api';
import { formatBRL, brlToUSD, formatUSD } from '@/lib/currency';
import { Product3DViewer } from './product-3d-viewer';
import { canGenerate3DThumbnail, generate3DThumbnailBlob, isFormatRenderable3D } from '@/lib/thumbnail-generator';

interface EditProductModalProps {
  product: Product;
  onClose: () => void;
  onSuccess: () => void;
}

export function EditProductModal({
  product,
  onClose,
  onSuccess,
}: EditProductModalProps) {
  const [title, setTitle] = useState(product.title);
  const [description, setDescription] = useState(product.description || '');
  const [price, setPrice] = useState(String(product.price));
  const [assetType, setAssetType] = useState<AssetType>(product.asset_type);
  const [status, setStatus] = useState<ProductStatus>(product.status);
  const [robloxAssetId, setRobloxAssetId] = useState(
    product.roblox_asset_id || ''
  );

  // Fotos
  const [thumbnailUrl, setThumbnailUrl] = useState(product.thumbnail_url || '');
  const [imageFrontUrl, setImageFrontUrl] = useState(product.image_front_url || '');
  const [imageBackUrl, setImageBackUrl] = useState(product.image_back_url || '');
  const [imageLeftUrl, setImageLeftUrl] = useState(product.image_left_url || '');
  const [imageRightUrl, setImageRightUrl] = useState(product.image_right_url || '');

  const initialGallery = Array.isArray(product.preview_images)
    ? product.preview_images
    : typeof product.preview_images === 'string'
    ? (() => {
        try {
          return JSON.parse(product.preview_images);
        } catch {
          return [];
        }
      })()
    : [];
  const [galleryImages, setGalleryImages] = useState<string[]>(initialGallery);
  const [previewVideos, setPreviewVideos] = useState<string[]>(product.preview_videos ?? []);
  const [isUploadingVideo, setIsUploadingVideo] = useState(false);

  // Modelo 3D (Principal e Arquivos do Pacote)
  const [model3DUrl, setModel3DUrl] = useState(product.model_3d_url || '');
  const [model3DFilename, setModel3DFilename] = useState(product.model_3d_filename || '');
  const [model3DFormat, setModel3DFormat] = useState(product.model_3d_format || '');
  const [model3DFilesize, setModel3DFilesize] = useState<number | null>(
    product.model_3d_filesize ?? null
  );

  const initial3DFiles: Product3DFile[] =
    product.model_3d_files && Array.isArray(product.model_3d_files) && product.model_3d_files.length > 0
      ? (product.model_3d_files as Product3DFile[])
      : product.model_3d_url
      ? [
          {
            url: product.model_3d_url,
            filename: product.model_3d_filename || 'modelo_3d',
            stored_filename: product.model_3d_filename || 'modelo_3d',
            format: product.model_3d_format || '3d',
            filesize: product.model_3d_filesize ?? 0,
          },
        ]
      : [];
  const [model3DFiles, setModel3DFiles] = useState<Product3DFile[]>(initial3DFiles);

  // Estados de upload e submissão
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isUploadingModel, setIsUploadingModel] = useState(false);
  const [isGenerating3DThumb, setIsGenerating3DThumb] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [preview3DOpen, setPreview3DOpen] = useState(false);

  const thumbInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const modelInputRef = useRef<HTMLInputElement>(null);

  // Renderiza a thumbnail 3D estática a partir do modelo enviado
  const handleGenerate3DThumbnail = async (urlToUse?: string, formatToUse?: string, files = model3DFiles) => {
    const targetUrl = urlToUse || model3DUrl;
    const targetFormat = formatToUse || model3DFormat;
    if (!targetUrl) return;

    try {
      setIsGenerating3DThumb(true);
      setErrorMsg(null);
      const blob = await generate3DThumbnailBlob(targetUrl, targetFormat, { files, productId: product.item_id });
      const file = new File([blob], `thumb_3d_${Date.now()}.png`, { type: 'image/png' });
      const res = await uploadImage(file);
      setThumbnailUrl(res.url);
      setImageFrontUrl(current => !current || current === thumbnailUrl ? res.url : current);
    } catch (err: unknown) {
      const error = err as { message?: string };
      setErrorMsg(error.message || 'Falha ao gerar thumbnail 3D.');
    } finally {
      setIsGenerating3DThumb(false);
    }
  };

  const numPrice = Number(price);
  const approxUSD = !isNaN(numPrice) && numPrice > 0 ? brlToUSD(numPrice) : null;

  // Upload Thumbnail
  const handleUploadThumbnail = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsUploadingImage(true);
      setErrorMsg(null);
      const res = await uploadImage(file);
      setThumbnailUrl(res.url);
      if (!imageFrontUrl) {
        setImageFrontUrl(res.url);
      }
    } catch (err: unknown) {
      const error = err as { message?: string };
      setErrorMsg(error.message || 'Falha ao enviar imagem.');
    } finally {
      setIsUploadingImage(false);
      if (thumbInputRef.current) thumbInputRef.current.value = '';
    }
  };

  // Upload Múltiplas Fotos para a Galeria
  const handleUploadGalleryImages = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    try {
      setIsUploadingImage(true);
      setErrorMsg(null);
      const results = await uploadImages(files);
      const newUrls = results.map((r) => r.url);
      setGalleryImages((prev) => [...prev, ...newUrls]);
    } catch (err: unknown) {
      const error = err as { message?: string };
      setErrorMsg(error.message || 'Falha ao enviar fotos adicionais.');
    } finally {
      setIsUploadingImage(false);
      if (galleryInputRef.current) galleryInputRef.current.value = '';
    }
  };

  const handleRemoveGalleryImage = (indexToRemove: number) => {
    setGalleryImages((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  // Upload de Foto de Ângulo Específico a partir de Arquivo
  const handleAngleUpload = async (angle: 'front' | 'back' | 'left' | 'right', file: File) => {
    try {
      setIsUploadingImage(true);
      setErrorMsg(null);
      const res = await uploadImage(file);
      if (angle === 'front') {
        setImageFrontUrl(res.url);
        if (!thumbnailUrl) setThumbnailUrl(res.url);
      } else if (angle === 'back') {
        setImageBackUrl(res.url);
      } else if (angle === 'left') {
        setImageLeftUrl(res.url);
      } else if (angle === 'right') {
        setImageRightUrl(res.url);
      }
    } catch (err: unknown) {
      const error = err as { message?: string };
      setErrorMsg(error.message || 'Falha ao enviar foto do ângulo.');
    } finally {
      setIsUploadingImage(false);
    }
  };

  // Upload de Arquivos 3D (Suporta múltiplos formatos e pacotes)
  const handleUploadModel3D = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    try {
      setIsUploadingModel(true);
      setErrorMsg(null);
      setUploadNotice(null);
      const results = await uploadModels3D(files, assetType, removed =>
        setUploadNotice(removedFilesMessage(removed)));
      if (results.length > 0) {
        const updated = [...model3DFiles, ...results];
        setModel3DFiles(updated);

        // Se ainda não tem modelo principal selecionado, define o primeiro renderizável ou primeiro da lista
        if (!model3DUrl) {
          const primary = results.find((r) => isFormatRenderable3D(r.format)) || results[0];
          setModel3DUrl(primary.url);
          setModel3DFilename(primary.filename);
          setModel3DFormat(primary.format);
          setModel3DFilesize(primary.filesize);

          if (canGenerate3DThumbnail(primary.format)) void handleGenerate3DThumbnail(primary.url, primary.format, updated);
        } else if (isFormatRenderable3D(model3DFormat)) {
          void handleGenerate3DThumbnail(model3DUrl, model3DFormat ?? undefined, updated);
        }
      }
    } catch (err: unknown) {
      const error = err as { message?: string };
      setErrorMsg(error.message || 'Falha ao enviar os arquivos.');
    } finally {
      setIsUploadingModel(false);
      if (modelInputRef.current) modelInputRef.current.value = '';
    }
  };

  const handleSetPrimaryModel = (file: Product3DFile) => {
    setModel3DUrl(file.url);
    setModel3DFilename(file.filename);
    setModel3DFormat(file.format);
    setModel3DFilesize(file.filesize);
    handleGenerate3DThumbnail(file.url, file.format);
  };

  const handleRemoveModel3DFile = (indexToRemove: number) => {
    const fileToRemove = model3DFiles[indexToRemove];
    const updated = model3DFiles.filter((_, idx) => idx !== indexToRemove);
    setModel3DFiles(updated);

    if (fileToRemove && fileToRemove.url === model3DUrl) {
      if (updated.length > 0) {
        handleSetPrimaryModel(updated[0]);
      } else {
        setModel3DUrl('');
        setModel3DFilename('');
        setModel3DFormat('');
        setModel3DFilesize(null);
        setPreview3DOpen(false);
      }
    }
  };

  const assetRules = getUgcCategory(assetType);
  const acceptedFormats = formatsFor(assetType).map((format) => '.' + format);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isUploadingVideo) return;
    setErrorMsg(null);

    if (!title.trim() || title.trim().length < 2) {
      setErrorMsg('O título do produto deve ter pelo menos 2 caracteres.');
      return;
    }

    if (isNaN(numPrice) || numPrice <= 0) {
      setErrorMsg('Informe um preço válido maior que zero.');
      return;
    }

    const attachmentError = ugcRequirements(
      assetType,
      model3DFiles.map((file) => file.filename),
      [thumbnailUrl, imageFrontUrl, imageBackUrl, imageLeftUrl, imageRightUrl, ...galleryImages].filter(Boolean),
      status === 'draft',
    );
    if (attachmentError) {
      setErrorMsg(attachmentError);
      return;
    }

    setIsSubmitting(true);

    try {
      const payload: UpdateProductPayload = {
        title: title.trim(),
        description: description.trim() || null,
        price: numPrice,
        asset_type: assetType,
        status: status,
        roblox_asset_id: robloxAssetId.trim() || null,
        thumbnail_url: thumbnailUrl.trim() || null,
        image_front_url: imageFrontUrl.trim() || thumbnailUrl.trim() || null,
        image_back_url: imageBackUrl.trim() || null,
        image_left_url: imageLeftUrl.trim() || null,
        image_right_url: imageRightUrl.trim() || null,
        preview_videos: previewVideos,
        preview_images: galleryImages,
        model_3d_url: model3DUrl.trim() || null,
        model_3d_filename: model3DFilename.trim() || null,
        model_3d_format: model3DFormat.trim() || null,
        model_3d_filesize: model3DFilesize || null,
        model_3d_files: model3DFiles.length > 0 ? model3DFiles : null,
      };

      await updateProduct(product.item_id, payload);
      onSuccess();
    } catch (err: unknown) {
      const error = err as { message?: string };
      setErrorMsg(error.message || 'Erro ao editar produto.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white dark:bg-[#121217] rounded-3xl border border-zinc-200 dark:border-zinc-800 max-w-2xl w-full p-5 sm:p-7 space-y-5 relative shadow-2xl text-[#191919] dark:text-zinc-100 my-8">
        <button
          onClick={onClose}
          type="button"
          aria-label="Fechar"
          className="absolute right-4 top-4 p-1.5 rounded-xl text-zinc-400 hover:text-zinc-800 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
        >
          <TbX className="w-5 h-5" />
        </button>

        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/40 text-[#00a2ff] text-[10px] font-bold uppercase tracking-wider">
            <span>Editar Item #{product.item_id}</span>
          </div>
          <h3 className="text-xl sm:text-2xl font-black">Editar Produto UGC</h3>
          <p className="text-xs text-zinc-500">
            Atualize dados, adicione mais fotos à galeria ou atualize o arquivo 3D para visualização interativa.
          </p>
        </div>

        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-300 text-xs flex items-center gap-2">
            <TbAlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
        {uploadNotice && (
          <div role="status" className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs flex items-start gap-2">
            <TbAlertCircle className="w-4 h-4 shrink-0 mt-px" />
            <span className="min-w-0 break-words [overflow-wrap:anywhere]">{uploadNotice}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <ProductVideoFields videos={previewVideos} setVideos={setPreviewVideos} uploading={isUploadingVideo} setUploading={setIsUploadingVideo} disabled={isSubmitting} />
          <div>
            <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
              Título do Produto *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-[#f2f4f5] dark:bg-zinc-900 border border-transparent focus:border-[#00a2ff] focus:bg-white dark:focus:bg-zinc-950 rounded-xl px-3.5 py-2 text-xs text-[#191919] dark:text-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
                Preço Base em Reais (R$) *
              </label>
              <input
                type="number"
                step="0.01"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full bg-[#f2f4f5] dark:bg-zinc-900 border border-transparent focus:border-[#00a2ff] focus:bg-white dark:focus:bg-zinc-950 rounded-xl px-3.5 py-2 text-xs text-[#191919] dark:text-white focus:outline-none"
              />
              <span className="text-[10px] text-zinc-500 mt-1 block">
                {approxUSD !== null ? `≈ ${formatUSD(approxUSD)} (USD)` : 'Informe o valor'}
              </span>
              <PriceFeeSummary price={price} />
            </div>
            <div>
              <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ProductStatus)}
                className="w-full bg-[#f2f4f5] dark:bg-zinc-900 border border-transparent focus:border-[#00a2ff] focus:bg-white dark:focus:bg-zinc-950 rounded-xl px-3.5 py-2 text-xs text-[#191919] dark:text-white focus:outline-none cursor-pointer"
              >
                <option value="published">Publicado</option>
                <option value="draft">Rascunho</option>
                <option value="pending_review">Em Revisão</option>
                <option value="archived">Arquivado</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
                Tipo de Ativo
              </label>
              <select
                value={assetType}
                onChange={(e) => setAssetType(e.target.value as AssetType)}
                  disabled={isUploadingModel}
                className="w-full bg-[#f2f4f5] dark:bg-zinc-900 border border-transparent focus:border-[#00a2ff] focus:bg-white dark:focus:bg-zinc-950 rounded-xl px-3.5 py-2 text-xs text-[#191919] dark:text-white focus:outline-none cursor-pointer"
              >
                <option value="accessory">Acessório</option>
                <option value="hat">Chapéu / Capuz</option>
                <option value="shirt">Camisa</option>
                <option value="pants">Calça</option>
                <option value="gear">Equipamento</option>
                <option value="other">Outro</option>
                  {Object.entries(ugcCategories).map(([value, rules]) => (
                    <option key={value} value={value}>{rules.label}</option>
                  ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
                Código / ID Externo
              </label>
              <input
                type="text"
                value={robloxAssetId}
                onChange={(e) => setRobloxAssetId(e.target.value)}
                className="w-full bg-[#f2f4f5] dark:bg-zinc-900 border border-transparent focus:border-[#00a2ff] focus:bg-white dark:focus:bg-zinc-950 rounded-xl px-3.5 py-2 text-xs text-[#191919] dark:text-white font-mono focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
              Descrição
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-[#f2f4f5] dark:bg-zinc-900 border border-transparent focus:border-[#00a2ff] focus:bg-white dark:focus:bg-zinc-950 rounded-xl px-3.5 py-2 text-xs text-[#191919] dark:text-white focus:outline-none resize-none"
            />
          </div>

          {/* =========================================================================
           * SEÇÃO DE FOTOS DO PRODUTO (MÚLTIPLAS FOTOS)
           * ========================================================================= */}
          <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-xs font-bold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-[#00a2ff]" />
                  <span>Galeria de Fotos do Produto</span>
                </h4>
                <p className="text-[10px] text-zinc-500">
                  Adicione mais fotos para o banco salvar na tabela de produtos.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <input
                  ref={galleryInputRef}
                  type="file"
                  multiple
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={handleUploadGalleryImages}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={isUploadingImage}
                  onClick={() => galleryInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-xl bg-[#00a2ff] hover:bg-[#008fe6] text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {isUploadingImage ? (
                    <TbLoader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <TbPlus className="w-3.5 h-3.5" />
                  )}
                  <span>+ Mais Fotos</span>
                </button>
              </div>
            </div>

            {/* Thumbnail / Capa Principal com Upload Direto */}
            <div className="p-3.5 rounded-xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div>
                  <label className="text-xs font-bold text-zinc-800 dark:text-zinc-200 block">
                    Foto Principal / Capa (Thumbnail)
                  </label>
                  <span className="text-[10px] text-zinc-500">
                    Selecione um arquivo de imagem (.png, .jpg, .webp).
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    ref={thumbInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={handleUploadThumbnail}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => thumbInputRef.current?.click()}
                    disabled={isUploadingImage}
                    className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {isUploadingImage ? (
                      <TbLoader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <TbUpload className="w-3.5 h-3.5" />
                    )}
                    <span>{thumbnailUrl ? 'Trocar Capa' : 'Enviar Arquivo da Capa'}</span>
                  </button>

                  {thumbnailUrl && (
                    <button
                      type="button"
                      onClick={() => setThumbnailUrl('')}
                      className="p-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:bg-red-50 dark:hover:bg-red-950/40 text-red-500 transition-colors"
                      title="Remover capa"
                    >
                      <TbTrash className="w-3.5 h-3.5" />
                    </button>
                  )}

                  {model3DUrl && ['glb', 'gltf', 'obj'].includes(model3DFormat.toLowerCase()) && (
                    <button
                      type="button"
                      onClick={() => handleGenerate3DThumbnail()}
                      disabled={isGenerating3DThumb}
                      className="px-2.5 py-1.5 rounded-xl border border-blue-500/30 bg-blue-500/10 hover:bg-blue-500/20 text-[#00a2ff] text-[11px] font-bold transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
                      title="Renderizar imagem 3D isométrica a partir do modelo 3D enviado"
                    >
                      {isGenerating3DThumb ? (
                        <TbLoader2 className="w-3.5 h-3.5 animate-spin text-[#00a2ff]" />
                      ) : (
                        <TbCamera className="w-3.5 h-3.5 text-[#00a2ff]" />
                      )}
                      <span>{isGenerating3DThumb ? 'Renderizando...' : 'Gerar Miniatura 3D'}</span>
                    </button>
                  )}
                </div>
              </div>

              {thumbnailUrl && (
                <div className="flex items-center gap-3 p-2 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={resolveFileUrl(thumbnailUrl)}
                    alt="Capa"
                    className="w-12 h-12 object-contain rounded-lg bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
                  />
                  <div className="text-[11px] truncate flex-1">
                    <span className="font-bold text-emerald-600 dark:text-emerald-400 block">
                      Arquivo de Capa Definido
                    </span>
                    <span className="text-zinc-500 truncate block text-[10px]">
                      {thumbnailUrl}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Ângulos Adicionais (Frente, Costas, Lados) com Upload Direto */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-bold text-zinc-700 dark:text-zinc-300 block">
                Fotos Multi-Ângulo (Upload de Arquivos)
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                {[
                  { label: 'Frente', url: imageFrontUrl, angle: 'front' as const },
                  { label: 'Costas', url: imageBackUrl, angle: 'back' as const },
                  { label: 'Lado Esq.', url: imageLeftUrl, angle: 'left' as const },
                  { label: 'Lado Dir.', url: imageRightUrl, angle: 'right' as const },
                ].map((item) => (
                  <div
                    key={item.angle}
                    className="p-2.5 rounded-xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 flex flex-col items-center gap-2 text-center"
                  >
                    <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">
                      {item.label}
                    </span>

                    <div className="w-full h-16 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center overflow-hidden">
                      {item.url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={resolveFileUrl(item.url)}
                          alt={item.label}
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <ImageIcon className="w-5 h-5 text-zinc-300 dark:text-zinc-700" />
                      )}
                    </div>

                    <div className="flex items-center gap-1 w-full">
                      <label className="flex-1 py-1 px-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-900 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-[10px] font-bold text-center cursor-pointer transition-colors truncate">
                        <span>{item.url ? 'Trocar' : 'Upload'}</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleAngleUpload(item.angle, file);
                          }}
                        />
                      </label>
                      {item.url && (
                        <button
                          type="button"
                          onClick={() => {
                            if (item.angle === 'front') setImageFrontUrl('');
                            if (item.angle === 'back') setImageBackUrl('');
                            if (item.angle === 'left') setImageLeftUrl('');
                            if (item.angle === 'right') setImageRightUrl('');
                          }}
                          className="p-1 rounded-lg text-zinc-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40"
                          title="Remover"
                        >
                          <TbTrash className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Lista de Fotos Adicionais da Galeria */}
            {galleryImages.length > 0 && (
              <div className="pt-2">
                <span className="text-[11px] font-bold text-zinc-700 dark:text-zinc-300 block mb-1.5">
                  Fotos Salvas na Galeria ({galleryImages.length}):
                </span>
                <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin">
                  {galleryImages.map((imgUrl, idx) => (
                    <div
                      key={idx}
                      className="relative w-16 h-16 rounded-xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 p-1 flex items-center justify-center shrink-0 group"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={resolveFileUrl(imgUrl)}
                        alt={`Foto ${idx + 1}`}
                        className="w-full h-full object-contain rounded-lg"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveGalleryImage(idx)}
                        className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-rose-500 text-white flex items-center justify-center opacity-80 hover:opacity-100 transition-opacity cursor-pointer shadow-xs"
                        title="Remover foto"
                      >
                        <TbTrash className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* =========================================================================
           * SEÇÃO DE ARQUIVOS E MODELOS 3D (.RBXM, .GLTF, .OBJ, .FBX, .ZIP, ETC.)
           * ========================================================================= */}
          <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-bold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5">
                  <TbBox className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Arquivos do produto</span>
                  {model3DFiles.length > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-indigo-500 text-white">
                      {model3DFiles.length} {model3DFiles.length === 1 ? 'arquivo' : 'arquivos'}
                    </span>
                  )}
                </h4>
                <p className="text-[10px] text-zinc-500">
                  Formatos aceitos · {acceptedFormats.join(', ')}
                </p>
              </div>

              <div>
                <input
                  ref={modelInputRef}
                  type="file"
                  multiple
                  accept={acceptedFormats.join(',')}
                  onChange={handleUploadModel3D}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={isUploadingModel}
                  onClick={() => modelInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {isUploadingModel ? (
                    <TbLoader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <TbUpload className="w-3.5 h-3.5" />
                  )}
                  <span>{model3DFiles.length > 0 ? 'Adicionar arquivos' : 'Enviar arquivos'}</span>
                </button>
              </div>
            </div>
            {assetRules && (
              <div className="text-xs text-zinc-600 dark:text-zinc-300 space-y-1">
                <p>{assetRules.guidance}</p>
                <p>Anexos obrigatórios · {assetRules.required.map(([label]) => label).join(', ')}
                  {assetType === 'textures' ? ', imagem de prévia' : ''}.
                </p>
                <p>Até 20 arquivos por envio e 100 MB por arquivo.</p>
              </div>
            )}


            <p className="text-xs text-muted-foreground">Para mostrar a skin no card, envie um GLB com as texturas incorporadas ou anexe o modelo com os arquivos de textura e material originais. Se enviar ZIP, mantenha o modelo e as texturas no pacote. Para arquivos nativos do Roblox, envie uma imagem de capa.</p>
            {/* Aviso explicativo sobre compras e downloads */}
            <div className="p-2.5 rounded-xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900/40 text-[11px] text-indigo-700 dark:text-indigo-300 flex items-start gap-2">
              <TbFileZip className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
              <span>
                <strong>Regra de Download do Comprador:</strong> Se você anexar mais de um arquivo, o comprador poderá baixar todos os arquivos compactados em uma única pasta <strong>.ZIP</strong> ou baixar arquivos individuais após a compra.
              </span>
            </div>

            {/* Lista dos Arquivos 3D Anexados */}
            {model3DFiles.length > 0 ? (
              <div className="space-y-2 pt-1">
                <span className="text-[11px] font-bold text-zinc-700 dark:text-zinc-300 block">
                  Arquivos Anexados ({model3DFiles.length}):
                </span>

                <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                  {model3DFiles.map((f, idx) => {
                    const isPrimary = f.url === model3DUrl;
                    const canRender = isFormatRenderable3D(f.format);

                    return (
                      <div
                        key={idx}
                        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded-xl border text-xs transition-colors ${
                          isPrimary
                            ? 'bg-indigo-50/60 dark:bg-indigo-950/40 border-indigo-300 dark:border-indigo-700/60'
                            : 'bg-white dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-lg bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 font-black text-[10px] flex items-center justify-center shrink-0 uppercase">
                            {f.format || '3D'}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-xs truncate block text-[#191919] dark:text-white" title={f.filename}>
                                {f.filename}
                              </span>
                              {isPrimary && (
                                <span className="px-1.5 py-0.2 rounded text-[9px] font-black uppercase bg-indigo-600 text-white shrink-0">
                                  Principal (3D / Capa)
                                </span>
                              )}
                            </div>
                            <span className="text-[10px] text-zinc-400 block">
                              {f.filesize ? `${(f.filesize / (1024 * 1024)).toFixed(2)} MB` : 'Pronto'} • Formato: {f.format?.toUpperCase() || '3D'}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                          {!isPrimary && (
                            <button
                              type="button"
                              onClick={() => handleSetPrimaryModel(f)}
                              className="px-2 py-1 rounded-lg bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 text-[10px] font-bold transition-colors cursor-pointer"
                              title="Definir este arquivo como modelo principal para o visualizador 3D e capa"
                            >
                              Tornar Principal
                            </button>
                          )}

                          {isPrimary && (
                            <button
                              type="button"
                              onClick={() => handleGenerate3DThumbnail()}
                              disabled={isGenerating3DThumb}
                              className="px-2 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold transition-colors flex items-center gap-1 cursor-pointer disabled:opacity-50"
                              title="Capturar foto 3D isométrica e salvar como foto principal / capa do produto"
                            >
                              {isGenerating3DThumb ? (
                                <TbLoader2 className="w-3 h-3 animate-spin text-emerald-500" />
                              ) : (
                                <TbCamera className="w-3 h-3" />
                              )}
                              <span>{isGenerating3DThumb ? 'Renderizando...' : 'Gerar Capa'}</span>
                            </button>
                          )}

                          {canRender && (
                            <button
                              type="button"
                              onClick={() => {
                                if (!isPrimary) handleSetPrimaryModel(f);
                                setPreview3DOpen(!preview3DOpen);
                              }}
                              className="px-2 py-1 rounded-lg bg-[#00a2ff]/10 hover:bg-[#00a2ff]/20 text-[#00a2ff] text-[10px] font-bold transition-colors flex items-center gap-1 cursor-pointer"
                            >
                              <TbEye className="w-3 h-3" />
                              <span>{preview3DOpen && isPrimary ? 'Fechar 3D' : 'Visualizar'}</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleRemoveModel3DFile(idx)}
                            className="p-1 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                            title="Remover arquivo"
                          >
                            <TbTrash className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Pré-visualização 3D em tempo real do modelo principal */}
                {preview3DOpen && model3DUrl && (
                  <div className="p-2 rounded-2xl bg-black border border-zinc-800 mt-2">
                    <span className="text-[11px] font-bold text-zinc-400 block mb-2 px-2">
                      Prévia 3D Interativa: ({model3DFilename})
                    </span>
                    <Product3DViewer
                      modelUrl={model3DUrl}
                      files={model3DFiles}
                      productId={product.item_id}
                      filename={model3DFilename}
                      format={model3DFormat}
                      className="h-64 aspect-auto"
                    />
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <input
                  type="url"
                  value={model3DUrl}
                  onChange={(e) => {
                    const url = e.target.value.trim();
                    setModel3DUrl(url);
                    const ext = url.split('.').pop() || '';
                    setModel3DFormat(ext);
                    if (url) {
                      setModel3DFiles([
                        {
                          url,
                          filename: url.split('/').pop() || 'modelo_3d',
                          stored_filename: url.split('/').pop() || 'modelo_3d',
                          format: ext,
                          filesize: 0,
                        },
                      ]);
                    } else {
                      setModel3DFiles([]);
                    }
                  }}
                  placeholder="Ou cole a URL direta de um arquivo 3D (.glb, .gltf, .obj, .rbxm)..."
                  className="w-full bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-3 py-2 text-xs text-[#191919] dark:text-white placeholder:text-zinc-400 focus:outline-none"
                />
              </div>
            )}
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting || isUploadingImage || isUploadingModel || isUploadingVideo}
              className="px-6 py-2.5 rounded-xl bg-[#00a2ff] hover:bg-[#008fe6] text-white text-xs font-bold shadow-md shadow-blue-500/20 flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <TbLoader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Salvando no Banco...</span>
                </>
              ) : (
                <>
                  <TbCheck className="w-3.5 h-3.5" />
                  <span>Atualizar no Banco</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
