'use client';

import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { TbCircleCheck, TbCloudUpload, TbShieldCheck, TbX, TbCircleX } from 'react-icons/tb';
import {
  dismissUploadTask,
  getServerUploadTasks,
  getUploadTasks,
  subscribeUploads,
  type UploadTask,
} from '@/lib/upload-progress';

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
}

function formatSeconds(ms: number) {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  if (seconds < 60) return `${seconds}s`;
  return `${Math.floor(seconds / 60)}min ${String(seconds % 60).padStart(2, '0')}s`;
}

/**
 * Painel flutuante com o andamento dos envios de arquivo.
 * Mostra o percentual real enquanto o navegador envia e, depois, a etapa de
 * validação/antivírus do servidor, para o usuário saber que a tela não travou.
 */
export function UploadProgressPanel() {
  const tasks = useSyncExternalStore(subscribeUploads, getUploadTasks, getServerUploadTasks);
  const [now, setNow] = useState(() => Date.now());
  const hasActive = tasks.some((task) => task.phase === 'uploading' || task.phase === 'scanning');

  // Atualiza o tempo decorrido enquanto houver envio em andamento.
  useEffect(() => {
    if (!hasActive) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [hasActive]);

  // Evita sair da página no meio de um envio.
  useEffect(() => {
    if (!hasActive) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [hasActive]);

  if (tasks.length === 0) return null;

  return (
    <div
      className="fixed bottom-6 left-6 z-[60] w-[340px] max-w-[calc(100vw-3rem)] space-y-2"
      role="status"
      aria-live="polite"
    >
      {tasks.map((task) => (
        <UploadCard key={task.id} task={task} now={now} />
      ))}
    </div>
  );
}

function UploadCard({ task, now }: { task: UploadTask; now: number }) {
  const percent = task.total > 0 ? Math.min(100, Math.round((task.loaded / task.total) * 100)) : 0;

  let icon: React.ReactNode;
  let title: string;
  let detail: string;
  let tone: string;

  switch (task.phase) {
    case 'uploading':
      icon = <TbCloudUpload className="w-4 h-4 text-indigo-600" />;
      title = `Enviando ${percent}%`;
      detail = `${formatBytes(task.loaded)} de ${formatBytes(task.total)}`;
      tone = 'bg-indigo-600';
      break;
    case 'scanning':
      icon = <TbShieldCheck className="w-4 h-4 text-amber-600 animate-pulse" />;
      title =
        task.kind === 'deliverable'
          ? 'Verificando vírus nos arquivos...'
          : 'Validando e verificando o arquivo...';
      detail = `Envio concluído. Isso pode levar alguns segundos · ${formatSeconds(
        now - (task.scanStartedAt ?? now)
      )}`;
      tone = 'bg-amber-500';
      break;
    case 'done':
      icon = <TbCircleCheck className="w-4 h-4 text-emerald-600" />;
      title = task.kind === 'deliverable' ? 'Arquivos verificados e enviados' : 'Arquivo enviado';
      detail = `Concluído em ${formatSeconds(now - task.startedAt)}`;
      tone = 'bg-emerald-500';
      break;
    default:
      icon = <TbCircleX className="w-4 h-4 text-red-600" />;
      title = 'Falha no envio';
      detail = task.message || 'Tente novamente.';
      tone = 'bg-red-500';
  }

  const finished = task.phase === 'done' || task.phase === 'error';

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xl p-3.5 animate-in slide-in-from-bottom-3 fade-in duration-200">
      <div className="flex items-start gap-2.5">
        <div className="mt-0.5 shrink-0">{icon}</div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-900 dark:text-white">{title}</span>
            {finished && (
              <button
                onClick={() => dismissUploadTask(task.id)}
                className="p-0.5 rounded text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 cursor-pointer"
                title="Fechar"
              >
                <TbX className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-zinc-400 truncate" title={task.label}>
            {task.label}
          </p>

          <div
            className="mt-2 h-1.5 w-full rounded-full bg-slate-100 dark:bg-zinc-800 overflow-hidden"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={task.phase === 'scanning' ? undefined : finished ? 100 : percent}
            aria-label={title}
          >
            {task.phase === 'scanning' ? (
              <div className={`h-full w-1/3 rounded-full ${tone} upload-indeterminate`} />
            ) : (
              <div
                className={`h-full rounded-full ${tone} transition-[width] duration-300 ease-out`}
                style={{ width: `${finished ? 100 : percent}%` }}
              />
            )}
          </div>

          <p
            className={`mt-1.5 text-[10px] ${
              task.phase === 'error' ? 'text-red-600' : 'text-slate-400 dark:text-zinc-500'
            }`}
          >
            {detail}
          </p>
        </div>
      </div>
    </div>
  );
}
