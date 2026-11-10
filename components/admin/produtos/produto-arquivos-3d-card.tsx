'use client';

import React from 'react';
import {
  Box,
  AlertCircle,
  FolderArchive,
  Trash2,
  Sparkles,
  Eye,
  UploadCloud,
  Loader2,
} from 'lucide-react';
import { Product3DFile } from '@/lib/api';
import { isFormatRenderable3D } from '@/lib/thumbnail-generator';
import { Product3DViewer } from '@/components/product/product-3d-viewer';

interface ProdutoArquivos3DCardProps {
  model3DFiles: Product3DFile[];
  model3DUrl: string;
  model3DFilename: string;
  model3DFormat: string;
  model3DUploadError: string | null;
  isUploading3D: boolean;
  isGenerating3DThumb: boolean;
  preview3DOpen: boolean;
  setPreview3DOpen: (val: boolean) => void;
  onModel3DUpload: (files: File[]) => void;
  onSetPrimary3D: (index: number) => void;
  onRemove3DFile: (index: number) => void;
  onGenerate3DThumbnail: (url?: string, format?: string) => void;
}

export function ProdutoArquivos3DCard({
  model3DFiles,
  model3DUrl,
  model3DFilename,
  model3DFormat,
  model3DUploadError,
  isUploading3D,
  isGenerating3DThumb,
  preview3DOpen,
  setPreview3DOpen,
  onModel3DUpload,
  onSetPrimary3D,
  onRemove3DFile,
  onGenerate3DThumbnail,
}: ProdutoArquivos3DCardProps) {
  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <Box className="w-4 h-4 text-emerald-600" />
          <span>Arquivos 3D & Pacotes</span>
          {model3DFiles.length > 0 && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-200">
              {model3DFiles.length} {model3DFiles.length === 1 ? 'arquivo' : 'arquivos'}
            </span>
          )}
        </div>
        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
          Até 1GB / arquivo
        </span>
      </div>

      {model3DUploadError && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
          <span>{model3DUploadError}</span>
        </div>
      )}

      {/* Regra de Download do Comprador */}
      <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200 text-[11px] text-emerald-900 flex items-start gap-2">
        <FolderArchive className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
        <div>
          <strong>Regra de Download do Comprador:</strong>
          <p className="text-[10px] text-emerald-700 mt-0.5">
            Se houver 1 arquivo, o comprador baixa o arquivo diretamente. Se houver 2 ou mais arquivos (ex: modelo + texturas ou formatos alternativos), a plataforma gera automaticamente um pacote <strong>.ZIP</strong> para download completo, permitindo também baixar arquivos avulsos.
          </p>
        </div>
      </div>

      {/* Lista de Arquivos 3D Carregados */}
      {model3DFiles.length > 0 ? (
        <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
          {model3DFiles.map((f, idx) => {
            const isPrimary = f.is_primary;
            const isRenderable = isFormatRenderable3D(f.format);

            return (
              <div
                key={idx}
                className={`p-3 rounded-xl border transition-all text-xs flex flex-col gap-2 ${
                  isPrimary
                    ? 'bg-emerald-50/80 border-emerald-300 shadow-xs'
                    : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Box
                      className={`w-4 h-4 shrink-0 ${
                        isPrimary ? 'text-emerald-600' : 'text-slate-500'
                      }`}
                    />
                    <span className="font-semibold text-slate-800 truncate" title={f.filename}>
                      {f.filename}
                    </span>
                    <span className="text-[9px] uppercase px-1.5 py-0.5 rounded font-black tracking-wider bg-slate-200 text-slate-700 shrink-0">
                      {f.format || '3D'}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {isPrimary && (
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 border border-emerald-300 px-2 py-0.5 rounded-full">
                        ★ Principal
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => onRemove3DFile(idx)}
                      className="p-1 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                      title="Remover arquivo"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-200/60">
                  <span>
                    {f.filesize
                      ? f.filesize > 1024 * 1024
                        ? `${(f.filesize / (1024 * 1024)).toFixed(2)} MB`
                        : `${(f.filesize / 1024).toFixed(1)} KB`
                      : 'Tamanho desconhecido'}
                  </span>

                  <div className="flex items-center gap-2">
                    {!isPrimary && (
                      <button
                        type="button"
                        onClick={() => onSetPrimary3D(idx)}
                        className="text-[10px] text-slate-600 hover:text-emerald-700 font-bold underline cursor-pointer"
                      >
                        Definir como Principal
                      </button>
                    )}
                    {isRenderable && isPrimary && (
                      <button
                        type="button"
                        onClick={() => onGenerate3DThumbnail(f.url, f.format)}
                        disabled={isGenerating3DThumb}
                        className="text-[10px] text-emerald-700 hover:text-emerald-800 font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <Sparkles className="w-3 h-3 text-emerald-600" />
                        <span>Gerar Capa</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="p-4 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 text-center space-y-2">
          <Box className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-xs text-slate-600">
            Nenhum arquivo 3D carregado ainda.
          </p>
          <p className="text-[10px] text-slate-400">
            Suporta <strong>.RBXM</strong>, <strong>.GLTF</strong>, <strong>.GLB</strong>, <strong>.OBJ</strong>, <strong>.FBX</strong>, <strong>.BLEND</strong>, <strong>.ZIP</strong> e texturas (até 1GB).
          </p>
        </div>
      )}

      {/* Visualizador 3D Embutido (Se o principal for renderável) */}
      {model3DUrl && isFormatRenderable3D(model3DFormat) && (
        <div className="space-y-2 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={() => setPreview3DOpen(!preview3DOpen)}
            className="w-full py-1.5 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{preview3DOpen ? 'Ocultar Visualizador 3D' : 'Testar Visualização 3D do Principal'}</span>
          </button>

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
      )}

      {/* Input para Upload */}
      <label className="w-full py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-xs">
        {isUploading3D ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
            <span>Enviando arquivos 3D...</span>
          </>
        ) : (
          <>
            <UploadCloud className="w-4 h-4 text-emerald-600" />
            <span>{model3DFiles.length > 0 ? '+ Adicionar Mais Arquivos 3D' : 'Upload Arquivos 3D (Até 1GB)'}</span>
          </>
        )}
        <input
          type="file"
          multiple
          accept=".glb,.gltf,.obj,.fbx,.blend,.dae,.stl,.ply,.3ds,.rbx,.rbxm,.rbxmx,.zip,.rar,.7z,.mtl,.png,.jpg,.jpeg,.webp,.tga,.dds,.bin"
          disabled={isUploading3D}
          className="hidden"
          onChange={(e) => {
            const files = Array.from(e.target.files || []);
            if (files.length > 0) onModel3DUpload(files);
          }}
        />
      </label>
    </div>
  );
}

