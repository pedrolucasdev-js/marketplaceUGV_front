'use client';

import React from 'react';
import { formatsFor, getUgcCategory } from '@/lib/ugc-policy';
import { TbBox, TbAlertCircle, TbFileZip, TbTrash, TbEye, TbCloudUpload, TbLoader2, TbPhotoPlus } from 'react-icons/tb';
import { Product3DFile } from '@/lib/api';
import { isFormatRenderable3D } from '@/lib/thumbnail-generator';
import { Product3DViewer } from '@/components/product/product-3d-viewer';

interface ProdutoArquivos3DCardProps {
  assetType: string;
  model3DFiles: Product3DFile[];
  productId?: number;
  model3DUrl: string;
  model3DFilename: string;
  model3DFormat: string;
  model3DUploadError: string | null;
  model3DUploadNotice?: string | null;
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
  assetType,
  model3DFiles,
  productId,
  model3DUrl,
  model3DFilename,
  model3DFormat,
  model3DUploadError,
  model3DUploadNotice,
  isUploading3D,
  isGenerating3DThumb,
  preview3DOpen,
  setPreview3DOpen,
  onModel3DUpload,
  onSetPrimary3D,
  onRemove3DFile,
  onGenerate3DThumbnail,
}: ProdutoArquivos3DCardProps) {
  const rules = getUgcCategory(assetType);
  const accepted = formatsFor(assetType).map((format) => '.' + format).join(',');
  return (
    <div className="bg-card p-6 rounded-xl border border-border shadow-xs space-y-4">
      <div className="flex items-center justify-between pb-3 border-b border-border">
        <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <TbBox className="w-4 h-4 text-emerald-600" />
          <span>Arquivos do produto</span>
          {model3DFiles.length > 0 && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
              {model3DFiles.length} {model3DFiles.length === 1 ? 'arquivo' : 'arquivos'}
            </span>
          )}
        </div>
      </div>

      <p className="break-words text-xs text-muted-foreground">Formatos aceitos · {accepted.replaceAll(',', ', ')}</p>
      <p className="text-xs text-muted-foreground">Até 200 MB por arquivo e 400 MB por envio. Cada ZIP pode ter até 1.000 entradas e 400 MB descompactados.</p>
      {rules && (
        <div className="text-xs text-muted-foreground space-y-1">
          <p>{rules.guidance}</p>
          <p>Anexos obrigatórios · {rules.required.map(([label]) => label).join(', ')}
            {assetType === 'textures' ? ', imagem de prévia' : ''}.
          </p>
        </div>
      )}
      <p className="text-xs text-muted-foreground">Para mostrar a skin no card, envie um GLB com as texturas incorporadas ou anexe o modelo com os arquivos de textura e material originais. Se enviar ZIP, mantenha o modelo e as texturas no pacote. Para arquivos nativos do Roblox, envie uma imagem de capa.</p>
      <p className="text-xs text-muted-foreground">
        <strong className="font-medium text-foreground">Variações:</strong> num ZIP com vários itens (ex.: mochila_gatinho.fbx + mochila_gatinho_ALB.png), o cliente troca de item pelas miniaturas no visualizador 3D. Texturas extras com o mesmo UV de um modelo (ex.: mochila_ALB.png, mochila_rosa_ALB.png) trocam só a textura do objeto.
      </p>
      {model3DUploadError && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2 min-w-0">
          <TbAlertCircle className="w-4 h-4 shrink-0 mt-px text-red-600" />
          <span className="min-w-0 break-words [overflow-wrap:anywhere]">{model3DUploadError}</span>
        </div>
      )}

      {model3DUploadNotice && (
        <div role="status" className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-start gap-2 min-w-0">
          <TbAlertCircle className="w-4 h-4 shrink-0 mt-px text-amber-600" />
          <span className="min-w-0 break-words [overflow-wrap:anywhere]">{model3DUploadNotice}</span>
        </div>
      )}

      {/* Regra de Download do Comprador */}
      <div className="p-2.5 rounded-lg bg-emerald-50/70 border border-emerald-200 text-[11px] text-emerald-900 flex items-start gap-2">
        <TbFileZip className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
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
                className={`p-3 rounded-xl border transition-all text-xs flex flex-col gap-2 ${isPrimary
                  ? 'bg-emerald-50/80 border-emerald-300 shadow-xs'
                  : 'bg-muted/50 border-border hover:border-border'
                  }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <TbBox
                      className={`w-4 h-4 shrink-0 ${isPrimary ? 'text-emerald-600' : 'text-muted-foreground'
                        }`}
                    />
                    <span className="font-semibold text-foreground truncate" title={f.filename}>
                      {f.filename}
                    </span>
                    <span className="text-[9px] px-1.5 py-0.5 rounded font-semibold bg-slate-200 text-foreground shrink-0">
                      {f.format || '3D'}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {isPrimary && (
                      <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-100 border border-emerald-300 px-2 py-0.5 rounded-full">
                        ★ Principal
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => onRemove3DFile(idx)}
                      className="p-1 rounded-lg text-muted-foreground hover:text-red-600 hover:bg-red-50 transition-colors"
                      title="Remover arquivo"
                    >
                      <TbTrash className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1 border-t border-border">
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
                        className="text-[10px] text-muted-foreground hover:text-emerald-700 font-semibold underline cursor-pointer"
                      >
                        Definir como Principal
                      </button>
                    )}
                    {isRenderable && isPrimary && (
                      <button
                        type="button"
                        onClick={() => onGenerate3DThumbnail(f.url, f.format)}
                        disabled={isGenerating3DThumb}
                        className="text-[10px] text-emerald-700 hover:text-emerald-800 font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <TbPhotoPlus className="w-3 h-3 text-emerald-600" />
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
        <div className="p-4 rounded-xl border border-dashed border-border bg-muted/70 text-center space-y-2">
          <TbBox className="w-8 h-8 text-muted-foreground mx-auto" />
          <p className="text-xs text-muted-foreground">
            Nenhum arquivo 3D carregado ainda.
          </p>
          <p className="text-[10px] text-muted-foreground">
            Envie os arquivos que serão entregues ao comprador.
          </p>
        </div>
      )}

      {/* Visualizador 3D Embutido (Se o principal for renderável) */}
      {model3DUrl && isFormatRenderable3D(model3DFormat) && (
        <div className="space-y-2 pt-2 border-t border-border">
          <button
            type="button"
            onClick={() => setPreview3DOpen(!preview3DOpen)}
            className="w-full py-1.5 px-3 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-semibold transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <TbEye className="w-3.5 h-3.5" />
            <span>{preview3DOpen ? 'Ocultar Visualizador 3D' : 'Testar Visualização 3D do Principal'}</span>
          </button>

          {preview3DOpen && (
            <div className="rounded-xl overflow-hidden border border-border shadow-inner">
              <Product3DViewer
                modelUrl={model3DUrl}
                files={model3DFiles}
                productId={productId}
                filename={model3DFilename}
                format={model3DFormat}
                className="h-64 aspect-auto"
              />
            </div>
          )}
        </div>
      )}

      {/* Input para Upload */}
      <label className="w-full py-2.5 px-3 rounded-lg bg-muted hover:bg-slate-200 border border-border text-foreground text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-xs">
        {isUploading3D ? (
          <>
            <TbLoader2 className="w-4 h-4 animate-spin text-emerald-600" />
            <span>Enviando arquivos 3D...</span>
          </>
        ) : (
          <>
            <TbCloudUpload className="w-4 h-4 text-emerald-600" />
            <span>{model3DFiles.length > 0 ? 'Adicionar arquivos' : 'Enviar arquivos'}</span>
          </>
        )}
        <input
          type="file"
          multiple
          accept={accepted}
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

