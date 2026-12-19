import { API_BASE_URL, getAuthSession } from '@/lib/api';

const changeEvent = 'ugc-chat-sync';

export function requestChatSync(conversationId: string) {
  window.dispatchEvent(new CustomEvent(changeEvent, { detail: conversationId }));
}

export function connectChatEvents(signal: AbortSignal) {
  let retry = 500;
  let timer: number | undefined;

  async function connect() {
    const { token } = getAuthSession();
    if (signal.aborted || !token) return;
    try {
      const options = {
        signal,
        cache: 'no-store' as const,
        headers: { Authorization: `Bearer ${token}`, Accept: 'text/event-stream' },
      };
      const response = await fetch(`${API_BASE_URL}/api/chat/events`, options).catch(error => {
        if (signal.aborted) throw error;
        return fetch('/api/backend/chat/events', options);
      });
      if (response.ok && response.body && response.headers.get('content-type')?.startsWith('text/event-stream')) {
        const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
        let buffer = '';
        try {
          while (!signal.aborted) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += value;
            let newline = buffer.indexOf('\n');
            while (newline !== -1) {
              const line = buffer.slice(0, newline).trimEnd();
              buffer = buffer.slice(newline + 1);
              if (line === 'data: ready' || /^data: \d+_\d+$/.test(line)) {
                retry = 500;
                requestChatSync(line.slice(6));
              }
              newline = buffer.indexOf('\n');
            }
            if (buffer.length > 1024) break;
          }
        } finally {
          await reader.cancel().catch(() => {});
        }
      } else {
        await response.body?.cancel();
      }
    } catch {
      // A sincronização periódica continua enquanto o canal se reconecta.
    }
    if (!signal.aborted) {
      timer = window.setTimeout(() => void connect(), retry);
      retry = Math.min(retry * 2, 30_000);
    }
  }

  signal.addEventListener('abort', () => window.clearTimeout(timer), { once: true });
  void connect();
}

export function startChatSync(load: () => Promise<void>, interval: number, conversationId?: string) {
  let stopped = false;
  let running = false;
  let pending = false;

  async function refresh() {
    if (stopped || document.visibilityState !== 'visible') return;
    if (running) {
      pending = true;
      return;
    }
    running = true;
    try {
      await load();
    } finally {
      running = false;
      if (pending) {
        pending = false;
        void refresh();
      }
    }
  }

  const onChange = (event: Event) => {
    const { detail } = event as CustomEvent<string>;
    if (!conversationId || detail === 'ready' || detail === conversationId) void refresh();
  };
  const refreshVisible = () => void refresh();
  const timer = window.setInterval(refreshVisible, interval);
  window.addEventListener(changeEvent, onChange);
  window.addEventListener('online', refreshVisible);
  document.addEventListener('visibilitychange', refreshVisible);
  refreshVisible();

  return () => {
    stopped = true;
    window.clearInterval(timer);
    window.removeEventListener(changeEvent, onChange);
    window.removeEventListener('online', refreshVisible);
    document.removeEventListener('visibilitychange', refreshVisible);
  };
}
