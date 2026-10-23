'use client';

import React, { useState, useRef } from 'react';
import {
  X,
  Check,
  Loader2,
  Upload,
  Image as ImageIcon,
  Box,
  Trash2,
  Plus,
  Eye,
  AlertCircle,
  Camera,
  Sparkles,
} from 'lucide-react';
import {
  AssetType,
  ProductStatus,
  createProduct,
  CreateProductPayload,
  uploadImage,
  uploadImages,
  uploadModel3D,
  resolveFileUrl,
} from '@/lib/api';
import { formatBRL, brlToUSD, formatUSD } from '@/lib/currency';
import { Product3DViewer } from './product-3d-viewer';
import { generate3DThumbnailBlob, isFormatRenderable3D } from '@/lib/thumbnail-generator';

interface CreateProductModalProps {
  userId: number;
  onClose: () => void;
  onSuccess: () => void;
}

export function CreateProductModal({
  userId,
  onClose,
  onSuccess,
}: CreateProductModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('55');
  const [assetType, setAssetType] = useState<AssetType>('accessory');
  const [status, setStatus] = useState<ProductStatus>('published');
  const [robloxAssetId, setRobloxAssetId] = useState('');

  // Fotos do produto
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [imageFrontUrl, setImageFrontUrl] = useState('');
  const [imageBackUrl, setImageBackUrl] = useState('');
  const [imageLeftUrl, setImageLeftUrl] = useState('');
  const [imageRightUrl, setImageRightUrl] = useState('');
  const [galleryImages, setGalleryImages] = useState<string[]>([]);

  // Modelo 3D
  const [model3DUrl, setModel3DUrl] = useState('');
  const [model3DFilename, setModel3DFilename] = useState('');
  const [model3DFormat, setModel3DFormat] = useState('');
  const [model3DFilesize, setModel3DFilesize] = useState<number | null>(null);

  // Estados de upload e submissão
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isUploadingModel, setIsUploadingModel] = useState(false);
  const [isGenerating3DThumb, setIsGenerating3DThumb] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [preview3DOpen, setPreview3DOpen] = useState(false);

  const thumbInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const modelInputRef = useRef<HTMLInputElement>(null);

  // Renderiza a thumbnail 3D estática estilo Roblox a partir do modelo enviado
  const handleGenerate3DThumbnail = async (urlToUse?: string, formatToUse?: string) => {
    const targetUrl = urlToUse || model3DUrl;
    const targetFormat = formatToUse || model3DFormat;
    if (!targetUrl) return;

    try {
      setIsGenerating3DThumb(true);
      setErrorMsg(null);
      const blob = await generate3DThumbnailBlob(targetUrl, targetFormat);
      const file = new File([blob], `thumb_roblox_${Date.now()}.png`, { type: 'image/png' });
      const res = await uploadImage(file);
      setThumbnailUrl(res.url);
      if (!imageFrontUrl) {
        setImageFrontUrl(res.url);
      }
    } catch (err: unknown) {
      const error = err as { message?: string };
      setErrorMsg(error.message || 'Falha ao gerar thumbnail 3D estilo Roblox.');
    } finally {
      setIsGenerating3DThumb(false);
    }
  };

  // Upload da Thumbnail / Capa Principal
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
      setErrorMsg(error.message || 'Falha ao enviar imagem principal.');
    } finally {
      setIsUploadingImage(false);
      if (thumbInputRef.current) thumbInputRef.current.value = '';
    }
  };

  // Upload de Múltiplas Fotos para a Galeria
  const handleUploadGalleryImages = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    try {
      setIsUploadingImage(true);
      setErrorMsg(null);
      const results = await uploadImages(files);
      const newUrls = results.map((r) => r.url);
      setGalleryImages((prev) => [...prev, ...newUrls]);

      // Se ainda não houver thumbnail, usa a primeira enviada
      if (!thumbnailUrl && newUrls.length > 0) {
        setThumbnailUrl(newUrls[0]);
      }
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

  // Upload do Modelo 3D
  const handleUploadModel3D = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsUploadingModel(true);
      setErrorMsg(null);
      const res = await uploadModel3D(file);
      setModel3DUrl(res.url);
      setModel3DFilename(res.filename);
      setModel3DFormat(res.format);
      setModel3DFilesize(res.filesize);

      // Gera automaticamente a thumbnail 3D estilo Roblox
      handleGenerate3DThumbnail(res.url, res.format);
    } catch (err: unknown) {
      const error = err as { message?: string };
      setErrorMsg(error.message || 'Falha ao enviar arquivo 3D.');
    } finally {
      setIsUploadingModel(false);
      if (modelInputRef.current) modelInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!title.trim() || title.trim().length < 2) {
      setErrorMsg('O título do produto deve ter pelo menos 2 caracteres.');
      return;
    }

    const numPrice = Number(price);
    if (isNaN(numPrice) || numPrice <= 0) {
      setErrorMsg('Informe um preço válido maior que zero.');
      return;
    }

    setIsSubmitting(true);

    try {
      const payload: CreateProductPayload = {
        creator_id: userId,
        title: title.trim(),
        description: description.trim() || null,
        price: numPrice,
        currency: 'BRL',
        asset_type: assetType,
        status: status,
        roblox_asset_id: robloxAssetId.trim() || null,
        thumbnail_url: thumbnailUrl.trim() || null,
        image_front_url: imageFrontUrl.trim() || thumbnailUrl.trim() || null,
        image_back_url: imageBackUrl.trim() || null,
        image_left_url: imageLeftUrl.trim() || null,
        image_right_url: imageRightUrl.trim() || null,
        preview_images: galleryImages.length > 0 ? galleryImages : null,
        model_3d_url: model3DUrl.trim() || null,
        model_3d_filename: model3DFilename.trim() || null,
        model_3d_format: model3DFormat.trim() || null,
        model_3d_filesize: model3DFilesize || null,
      };

      await createProduct(payload);
      onSuccess();
    } catch (err: unknown) {
      const error = err as { message?: string };
      setErrorMsg(error.message || 'Erro ao cadastrar produto no banco.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const numPrice = Number(price) || 0;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white dark:bg-[#121217] rounded-3xl border border-zinc-200 dark:border-zinc-800 max-w-2xl w-full p-5 sm:p-7 space-y-5 relative shadow-2xl text-[#191919] dark:text-zinc-100 my-8">
        <button
          onClick={onClose}
          type="button"
          aria-label="Fechar"
          className="absolute right-4 top-4 p-1.5 rounded-xl text-zinc-400 hover:text-zinc-800 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/40 text-[#00a2ff] text-[10px] font-bold uppercase tracking-wider">
            <span>Criador UGC • SQL Server Fastify</span>
          </div>
          <h3 className="text-xl sm:text-2xl font-black">Cadastrar Produto UGC</h3>
          <p className="text-xs text-zinc-500">
            Envie múltiplas fotos em ângulos diferentes e arquivos 3D (.glb, .gltf, .obj, .rbxm) para visualização completa.
          </p>
        </div>

        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Informações Básicas */}
          <div className="space-y-3">
            <div>
              <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
                Título do Item *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: Chapéu Valkyrie Celestial"
                className="w-full bg-[#f2f4f5] dark:bg-zinc-900 border border-transparent focus:border-[#00a2ff] focus:bg-white dark:focus:bg-zinc-950 rounded-xl px-3.5 py-2 text-xs text-[#191919] dark:text-white placeholder:text-zinc-400 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
                  Preço em Reais (R$) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="50.00"
                  className="w-full bg-[#f2f4f5] dark:bg-zinc-900 border border-transparent focus:border-[#00a2ff] focus:bg-white dark:focus:bg-zinc-950 rounded-xl px-3.5 py-2 text-xs text-[#191919] dark:text-white focus:outline-none"
                />
                <span className="text-[10px] text-zinc-500 mt-1 block">
                  ≈ {formatUSD(brlToUSD(numPrice))} (1 USD = R$ 5,50)
                </span>
              </div>
              <div>
                <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
                  Tipo de Item UGC *
                </label>
                <select
                  value={assetType}
                  onChange={(e) => setAssetType(e.target.value as AssetType)}
                  className="w-full bg-[#f2f4f5] dark:bg-zinc-900 border border-transparent focus:border-[#00a2ff] focus:bg-white dark:focus:bg-zinc-950 rounded-xl px-3.5 py-2 text-xs text-[#191919] dark:text-white focus:outline-none cursor-pointer"
                >
                  <option value="accessory">Acessório</option>
                  <option value="hat">Chapéu / Capuz</option>
                  <option value="shirt">Camisa</option>
                  <option value="pants">Calça</option>
                  <option value="gear">Equipamento</option>
                  <option value="other">Outro</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
                  Roblox Asset ID (opcional)
                </label>
                <input
                  type="text"
                  value={robloxAssetId}
                  onChange={(e) => setRobloxAssetId(e.target.value)}
                  placeholder="Ex: 1029384756"
                  className="w-full bg-[#f2f4f5] dark:bg-zinc-900 border border-transparent focus:border-[#00a2ff] focus:bg-white dark:focus:bg-zinc-950 rounded-xl px-3.5 py-2 text-xs text-[#191919] dark:text-white placeholder:text-zinc-400 focus:outline-none font-mono"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
                  Status Inicial
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ProductStatus)}
                  className="w-full bg-[#f2f4f5] dark:bg-zinc-900 border border-transparent focus:border-[#00a2ff] focus:bg-white dark:focus:bg-zinc-950 rounded-xl px-3.5 py-2 text-xs text-[#191919] dark:text-white focus:outline-none cursor-pointer"
                >
                  <option value="published">Publicado (Disponível)</option>
                  <option value="draft">Rascunho (Privado)</option>
                </select>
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
                placeholder="Detalhes sobre a criação..."
                className="w-full bg-[#f2f4f5] dark:bg-zinc-900 border border-transparent focus:border-[#00a2ff] focus:bg-white dark:focus:bg-zinc-950 rounded-xl px-3.5 py-2 text-xs text-[#191919] dark:text-white placeholder:text-zinc-400 focus:outline-none resize-none"
              />
            </div>
          </div>

          {/* =========================================================================
           * SEÇÃO DE FOTOS DO PRODUTO (MÚLTIPLAS FOTOS)
           * ========================================================================= */}
          <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-xs font-bold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-[#00a2ff]" />
                  <span>Fotos do Produto (Galeria & Ângulos)</span>
                </h4>
                <p className="text-[10px] text-zinc-500">
                  Envie múltiplas imagens para o cliente visualizar frente, lados e detalhes.
                </p>
              </div>

              {/* Botão de Envio de Múltiplas Fotos */}
              <div className="flex items-center gap-2">
                <input
                  ref={galleryInputRef}
                  type="file"
                  multiple
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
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
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Plus className="w-3.5 h-3.5" />
                  )}
                  <span>+ Adicionar Fotos</span>
                </button>
              </div>
            </div>

            {/* Thumbnail / Capa */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center pt-1">
              <div>
                <label className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-400 block mb-1">
                  Foto Principal / Capa (Thumbnail)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="url"
                    value={thumbnailUrl}
                    onChange={(e) => setThumbnailUrl(e.target.value)}
                    placeholder="URL ou envie ao lado..."
                    className="flex-1 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-3 py-1.5 text-xs text-[#191919] dark:text-white placeholder:text-zinc-400 focus:outline-none"
                  />
                  <input
                    ref={thumbInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleUploadThumbnail}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => thumbInputRef.current?.click()}
                    disabled={isUploadingImage}
                    className="p-2 rounded-xl border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-300 transition-colors cursor-pointer"
                    title="Upload da foto de capa"
                  >
                    <Upload className="w-3.5 h-3.5" />
                  </button>

                  {model3DUrl && ['glb', 'gltf', 'obj'].includes(model3DFormat.toLowerCase()) && (
                    <button
                      type="button"
                      onClick={() => handleGenerate3DThumbnail()}
                      disabled={isGenerating3DThumb}
                      className="px-2.5 py-1.5 rounded-xl border border-blue-500/30 bg-blue-500/10 hover:bg-blue-500/20 text-[#00a2ff] text-[11px] font-bold transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
                      title="Renderizar imagem 3D isométrica estilo Roblox a partir do modelo 3D enviado"
                    >
                      {isGenerating3DThumb ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#00a2ff]" />
                      ) : (
                        <Camera className="w-3.5 h-3.5 text-[#00a2ff]" />
                      )}
                      <span>{isGenerating3DThumb ? 'Renderizando...' : 'Gerar 3D Roblox'}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Preview da Capa */}
              {thumbnailUrl && (
                <div className="flex items-center gap-2.5 p-2 rounded-xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={resolveFileUrl(thumbnailUrl)}
                    alt="Capa"
                    className="w-10 h-10 object-contain rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800"
                  />
                  <div className="text-[11px] truncate flex-1">
                    <span className="font-bold text-emerald-600 dark:text-emerald-400 block">Capa Definida</span>
                    <span className="text-zinc-400 truncate block text-[10px]">{thumbnailUrl}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Ângulos Adicionais (Frente, Costas, Lados) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
              <div>
                <label className="text-[10px] font-semibold text-zinc-500 block mb-0.5">Frente</label>
                <input
                  type="text"
                  value={imageFrontUrl}
                  onChange={(e) => setImageFrontUrl(e.target.value)}
                  placeholder="URL frente..."
                  className="w-full bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg px-2 py-1 text-[11px] text-[#191919] dark:text-white"
                />
              </div>
              <div>
                <label className="text-[10px] font-semibold text-zinc-500 block mb-0.5">Costas</label>
                <input
                  type="text"
                  value={imageBackUrl}
                  onChange={(e) => setImageBackUrl(e.target.value)}
                  placeholder="URL costas..."
                  className="w-full bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg px-2 py-1 text-[11px] text-[#191919] dark:text-white"
                />
              </div>
              <div>
                <label className="text-[10px] font-semibold text-zinc-500 block mb-0.5">Lado Esq.</label>
                <input
                  type="text"
                  value={imageLeftUrl}
                  onChange={(e) => setImageLeftUrl(e.target.value)}
                  placeholder="URL esq..."
                  className="w-full bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg px-2 py-1 text-[11px] text-[#191919] dark:text-white"
                />
              </div>
              <div>
                <label className="text-[10px] font-semibold text-zinc-500 block mb-0.5">Lado Dir.</label>
                <input
                  type="text"
                  value={imageRightUrl}
                  onChange={(e) => setImageRightUrl(e.target.value)}
                  placeholder="URL dir..."
                  className="w-full bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg px-2 py-1 text-[11px] text-[#191919] dark:text-white"
                />
              </div>
            </div>

            {/* Lista de Fotos Adicionais da Galeria */}
            {galleryImages.length > 0 && (
              <div className="pt-2">
                <span className="text-[11px] font-bold text-zinc-700 dark:text-zinc-300 block mb-1.5">
                  Fotos na Galeria ({galleryImages.length}):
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
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* =========================================================================
           * SEÇÃO DE MODELO 3D (GLB, GLTF, OBJ, RBXM)
           * ========================================================================= */}
          <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-xs font-bold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5">
                  <Box className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Modelo 3D para Visualização e Download</span>
                </h4>
                <p className="text-[10px] text-zinc-500">
                  Visualização 3D no card/site: <strong>.GLB</strong>, <strong>.GLTF</strong>, <strong>.OBJ</strong> • Roblox Studio: <strong>.RBXM</strong>, <strong>.RBX</strong>
                </p>
              </div>

              <div>
                <input
                  ref={modelInputRef}
                  type="file"
                  accept=".glb,.gltf,.obj,.fbx,.rbx,.rbxm,.rbxmx,.zip,.blend"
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
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" />
                  )}
                  <span>Upload 3D</span>
                </button>
              </div>
            </div>

            {/* Informações do Arquivo 3D enviado */}
            {model3DUrl ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 rounded-xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold text-xs uppercase">
                      {model3DFormat || '3D'}
                    </div>
                    <div>
                      <span className="font-bold text-xs block text-[#191919] dark:text-white">
                        {model3DFilename || 'modelo_3d'}
                      </span>
                      <span className="text-[10px] text-zinc-400 block">
                        {model3DFilesize ? `${(model3DFilesize / 1024).toFixed(1)} KB` : 'Arquivo pronto'} • Formato: {model3DFormat?.toUpperCase() || '3D'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleGenerate3DThumbnail()}
                      disabled={isGenerating3DThumb}
                      className="px-3 py-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      title="Capturar foto 3D isométrica e salvar como foto principal / capa do produto"
                    >
                      {isGenerating3DThumb ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-500" />
                      ) : (
                        <Camera className="w-3.5 h-3.5" />
                      )}
                      <span>{isGenerating3DThumb ? 'Renderizando...' : 'Definir como Capa'}</span>
                    </button>

                    {isFormatRenderable3D(model3DFormat) && (
                      <button
                        type="button"
                        onClick={() => setPreview3DOpen(!preview3DOpen)}
                        className="px-3 py-1.5 rounded-lg bg-[#00a2ff]/10 hover:bg-[#00a2ff]/20 text-[#00a2ff] text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>{preview3DOpen ? 'Fechar 3D' : 'Testar Visualização 3D'}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setModel3DUrl('');
                        setModel3DFilename('');
                        setModel3DFormat('');
                        setModel3DFilesize(null);
                        setPreview3DOpen(false);
                      }}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                      title="Remover modelo 3D"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Pré-visualização 3D em tempo real dentro do Modal */}
                {preview3DOpen && (
                  <div className="p-2 rounded-2xl bg-black border border-zinc-800">
                    <span className="text-[11px] font-bold text-zinc-400 block mb-2 px-2">
                      Prévia 3D Interativa:
                    </span>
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
              <div className="flex items-center gap-2">
                <input
                  type="url"
                  value={model3DUrl}
                  onChange={(e) => {
                    setModel3DUrl(e.target.value);
                    const ext = e.target.value.split('.').pop() || '';
                    setModel3DFormat(ext);
                  }}
                  placeholder="Ou cole a URL direta de um arquivo 3D..."
                  className="w-full bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-3 py-2 text-xs text-[#191919] dark:text-white placeholder:text-zinc-400 focus:outline-none"
                />
              </div>
            )}
          </div>

          {/* Botões do Rodapé */}
          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold text-zinc-500 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting || isUploadingImage || isUploadingModel}
              className="px-6 py-2.5 rounded-xl bg-[#00a2ff] hover:bg-[#008fe6] text-white text-xs font-bold shadow-md shadow-blue-500/20 flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Cadastrando no Banco...</span>
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Salvar Produto no Banco</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
