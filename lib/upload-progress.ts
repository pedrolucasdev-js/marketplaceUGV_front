/**
 * Estado global dos envios de arquivo em andamento.
 *
 * Cada envio passa por duas etapas:
 *  1. "uploading": o navegador está enviando os bytes (progresso real, em %).
 *  2. "scanning": o servidor já recebeu tudo e está validando os arquivos e
 *     verificando vírus (ClamAV). Não há percentual para esta etapa, então a
 *     barra fica animada e mostra o tempo decorrido.
 * Depois vem "done" ou "error", exibidos por alguns segundos.
 */

export type UploadPhase = 'uploading' | 'scanning' | 'done' | 'error';

/** "deliverable" = arquivos entregáveis (sempre passam pelo antivírus). */
export type UploadKind = 'media' | 'deliverable';

export interface UploadTask {
  id: number;
  label: string;
  kind: UploadKind;
  fileCount: number;
  loaded: number;
  total: number;
  phase: UploadPhase;
  startedAt: number;
  scanStartedAt?: number;
  message?: string;
}

type Listener = () => void;

let tasks: UploadTask[] = [];
let nextId = 1;
const listeners = new Set<Listener>();
const DONE_VISIBLE_MS = 2500;
const ERROR_VISIBLE_MS = 6000;

function emit() {
  for (const listener of listeners) listener();
}

function patch(id: number, changes: Partial<UploadTask>) {
  tasks = tasks.map((task) => (task.id === id ? { ...task, ...changes } : task));
  emit();
}

function removeLater(id: number, delay: number) {
  setTimeout(() => {
    tasks = tasks.filter((task) => task.id !== id);
    emit();
  }, delay);
}

export function subscribeUploads(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getUploadTasks(): UploadTask[] {
  return tasks;
}

const EMPTY: UploadTask[] = [];
export function getServerUploadTasks(): UploadTask[] {
  return EMPTY;
}

export function dismissUploadTask(id: number) {
  tasks = tasks.filter((task) => task.id !== id);
  emit();
}

/** Registra um envio e devolve as funções para atualizar seu andamento. */
export function startUploadTask(files: File[], kind: UploadKind) {
  const total = files.reduce((sum, file) => sum + file.size, 0);
  const id = nextId++;
  tasks = [
    ...tasks,
    {
      id,
      label: files.length === 1 ? files[0].name : `${files.length} arquivos`,
      kind,
      fileCount: files.length,
      loaded: 0,
      total,
      phase: 'uploading',
      startedAt: Date.now(),
    },
  ];
  emit();

  return {
    progress(loaded: number, totalBytes?: number) {
      patch(id, { loaded, total: totalBytes && totalBytes > 0 ? totalBytes : total });
    },
    scanning() {
      patch(id, { phase: 'scanning', loaded: total, scanStartedAt: Date.now() });
    },
    done() {
      patch(id, { phase: 'done' });
      removeLater(id, DONE_VISIBLE_MS);
    },
    fail(message: string) {
      patch(id, { phase: 'error', message });
      removeLater(id, ERROR_VISIBLE_MS);
    },
  };
}
