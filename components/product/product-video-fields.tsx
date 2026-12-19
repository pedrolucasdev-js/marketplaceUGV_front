'use client';

import { useState, type ChangeEvent, type Dispatch, type SetStateAction } from 'react';
import { TbMovie, TbLoader2, TbTrash } from 'react-icons/tb';
import { MAX_PRODUCT_VIDEOS as maxVideos, resolveFileUrl, uploadProductVideo } from '@/lib/api';

interface ProductVideoFieldsProps {
  videos: string[];
  setVideos: Dispatch<SetStateAction<string[]>>;
  uploading: boolean;
  setUploading: (uploading: boolean) => void;
  disabled?: boolean;
}

export function ProductVideoFields({ videos, setVideos, uploading, setUploading, disabled }: ProductVideoFieldsProps) {
  const [error, setError] = useState('');

  async function handleUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || uploading || disabled || videos.length >= maxVideos) return;
    setError('');
    setUploading(true);
    try {
      const video = await uploadProductVideo(file);
      setVideos(current => current.length < maxVideos ? [...current, video.url] : current);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível enviar o vídeo.');
    } finally {
      setUploading(false);
    }
  }

  return (
    <fieldset disabled={disabled} className="min-w-0 space-y-3 rounded-xl border border-border p-4">
      <legend className="px-1 text-sm font-semibold">Vídeos do produto</legend>
      <p className="text-xs text-muted-foreground">Até 5 vídeos MP4 ou WebM de 20 MB cada.</p>
      {videos.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {videos.map((url, index) => (
            <li key={url} className="min-w-0 overflow-hidden rounded-lg border border-border">
              <video src={resolveFileUrl(url)} aria-label={`Vídeo ${index + 1}`} controls playsInline preload="metadata" className="aspect-video w-full bg-black object-contain" />
              <button type="button" onClick={() => setVideos(current => current.filter(video => video !== url))} className="flex w-full items-center justify-center gap-1 px-2 py-2 text-xs text-rose-600 hover:bg-rose-500/10">
                <TbTrash aria-hidden="true" className="size-3.5" /> Remover vídeo {index + 1}
              </button>
            </li>
          ))}
        </ul>
      )}
      <label className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-semibold has-[:focus-visible]:outline-2 has-[:disabled]:opacity-60">
        {uploading ? <TbLoader2 aria-hidden="true" className="size-4 animate-spin" /> : <TbMovie aria-hidden="true" className="size-4" />}
        {uploading ? 'Enviando vídeo…' : videos.length >= maxVideos ? 'Limite de vídeos atingido' : 'Adicionar vídeo'}
        <input type="file" accept=".mp4,.webm,video/mp4,video/webm" className="sr-only" disabled={uploading || videos.length >= maxVideos} onChange={handleUpload} />
      </label>
      {error && <p role="alert" className="text-xs text-rose-700 dark:text-rose-400">{error}</p>}
    </fieldset>
  );
}
