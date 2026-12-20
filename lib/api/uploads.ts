/** Upload de imagens, vídeos e arquivos 3D (com barra de progresso). */
import { startUploadTask, type UploadKind } from '../upload-progress';
import { API_BASE_URL } from './client';
import type { AssetType } from './products';

/* =========================================================================
 * MÓDULO DE UPLOAD DE ARQUIVOS (Imagens e Modelos 3D Digitais)
 * ========================================================================= */

/**
 * Envia um FormData mostrando o andamento no painel global de envios
 * (components/upload-progress-panel.tsx). Usa XMLHttpRequest porque o fetch
 * não informa o progresso do envio. Quando o navegador termina de enviar,
 * o servidor ainda valida os arquivos e passa o antivírus: essa espera
 * aparece como etapa "verificando".
 */
function sendUpload<T>(endpoint: string, body: FormData, files: File[], kind: UploadKind): Promise<T> {
  const task = startUploadTask(files, kind);

  const send = (url: string) =>
    new Promise<{ status: number; data: unknown }>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', url);
      const token = typeof window !== 'undefined' ? localStorage.getItem('ugc_auth_token') : null;
      if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);

      xhr.upload.onprogress = (event) => {
        task.progress(event.loaded, event.lengthComputable ? event.total : undefined);
      };
      xhr.upload.onload = () => task.scanning();
      xhr.onload = () => {
        let data: unknown = null;
        try {
          data = JSON.parse(xhr.responseText);
        } catch {
          data = null;
        }
        resolve({ status: xhr.status, data });
      };
      xhr.onerror = () => reject(new Error('network'));
      xhr.send(body);
    });

  return (async () => {
    let result: { status: number; data: unknown };
    try {
      try {
        result = await send(`${API_BASE_URL}${endpoint}`);
      } catch {
        // Mesmo fallback do request(): tenta pelo proxy do Next.
        result = await send(`/api/backend${endpoint.replace(/^\/api/, '')}`).catch(() => {
          throw new Error(
            'Não foi possível conectar ao servidor backend. Verifique se a API está rodando na porta 3333.'
          );
        });
      }
    } catch (error) {
      task.fail(error instanceof Error ? error.message : 'Falha no envio.');
      throw error;
    }

    const data = result.data as { message?: string; error?: unknown; details?: unknown } | null;
    if (result.status < 200 || result.status >= 300) {
      const message =
        data?.message ||
        (typeof data?.error === 'string' ? data.error : null) ||
        'Ocorreu um erro ao processar a requisição.';
      task.fail(message);
      const error = new Error(message) as Error & { statusCode?: number; details?: unknown };
      error.statusCode = result.status;
      error.details = data?.details;
      throw error;
    }

    task.done();
    return data as T;
  })();
}

export interface ImageUploadResult {
  url: string;
  filename: string;
  filesize: number;
}

export interface Model3DUploadResult {
  url: string;
  filename: string;
  stored_filename: string;
  format: string;
  filesize: number;
}

export async function uploadImage(file: File): Promise<ImageUploadResult> {
  return uploadMedia(file, '/api/upload/image');
}

export async function uploadHeroMedia(file: File): Promise<ImageUploadResult> {
  return uploadMedia(file, '/api/upload/hero-media');
}

export const MAX_PRODUCT_VIDEOS = 5;
export const isProductVideo = (file: File) => /\.(mp4|webm)$/i.test(file.name);

export async function uploadProductVideo(file: File): Promise<ImageUploadResult> {
  if (!isProductVideo(file) || file.size > 20 * 1024 * 1024) {
    throw new Error('Selecione um vídeo MP4 ou WebM de até 20 MB.');
  }
  return uploadMedia(file, '/api/upload/product-video');
}

async function uploadMedia(file: File, endpoint: string): Promise<ImageUploadResult> {
  const formData = new FormData();
  formData.append('file', file);

  const res = await sendUpload<{
    success: boolean;
    data: ImageUploadResult;
    message: string;
  }>(endpoint, formData, [file], 'media');

  if (!res?.success || !res.data?.url?.trim()) {
    throw new Error(res?.message || 'O servidor não retornou a URL do arquivo enviado.');
  }

  return res.data;
}

export async function uploadImages(files: File[]): Promise<ImageUploadResult[]> {
  if (!files || files.length === 0) return [];

  const formData = new FormData();
  files.forEach((file) => formData.append('files', file));
  const response = await sendUpload<{ data: { images: ImageUploadResult[] } }>(
    '/api/upload/images',
    formData,
    files,
    'media'
  );
  return response.data.images;
}

export async function uploadModel3D(file: File): Promise<Model3DUploadResult> {
  const formData = new FormData();
  formData.append('file', file);

  const res = await sendUpload<{
    success: boolean;
    data: Model3DUploadResult;
    message: string;
  }>('/api/upload/model-3d', formData, [file], 'deliverable');

  return res.data;
}

export interface Product3DFile {
  url: string;
  filename: string;
  stored_filename?: string;
  format: string;
  filesize: number;
  is_primary?: boolean;
}

/**
 * Envia múltiplos arquivos 3D (formatos variados, pacotes e texturas)
 */
/** Texto para avisar o vendedor sobre os arquivos que o servidor retirou do pacote. */
export function removedFilesMessage(removed: readonly string[]) {
  const names = removed.map(name => name.split('/').pop() || name);
  const shown = names.slice(0, 6).join(', ');
  const rest = names.length > 6 ? ` e mais ${names.length - 6}` : '';
  return `${removed.length} arquivo(s) em formato não aceito foram retirados do pacote (código, ZIPs internos ou backups): ${shown}${rest}. O restante foi enviado normalmente.`;
}

export async function uploadModels3D(
  files: File[],
  assetType?: AssetType,
  onRemoved?: (removed: string[]) => void,
): Promise<Product3DFile[]> {
  if (files.length === 0) return [];

  const formData = new FormData();
  files.forEach((file) => formData.append('files', file));
  const suffix = assetType ? '?' + new URLSearchParams({ asset_type: assetType }) : '';
  const response = await sendUpload<{ data: { files: (Product3DFile & { removed_files?: string[] })[] } }>(
    '/api/upload/models-3d' + suffix,
    formData,
    files,
    'deliverable'
  );
  // A lista de removidos é só um aviso: não deve ir para os anexos do produto.
  const removed = response.data.files.flatMap(file => file.removed_files ?? []);
  if (removed.length) onRemoved?.(removed);
  return response.data.files.map(file => {
    const attachment: Product3DFile & { removed_files?: string[] } = { ...file };
    delete attachment.removed_files;
    return attachment;
  });
}
