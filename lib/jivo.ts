/**
 * Utilitários de Integração e Controle do JivoChat
 * Configurado 100% em Português (Brasil) com controle estrito de exibição por rota
 */

declare global {
  interface Window {
    jivo_api?: {
      open?: () => void;
      close?: () => void;
      chatMode?: () => void;
      clearHistory?: () => void;
      setContactInfo?: (data: {
        name?: string;
        email?: string;
        phone?: string;
        description?: string;
      }) => void;
      setUserToken?: (token: string) => void;
      setCustomData?: (data: Array<{ title: string; content: string }>) => void;
      custom_data?: Record<string, string | number>;
    };
    jivo_config?: {
      lang?: string;
      widget_id?: string;
      [key: string]: unknown;
    };
    jivo_onLoadCallback?: () => void;
    jivo_onOpen?: () => void;
    jivo_onClose?: () => void;
    jivo_onMessageSent?: () => void;
    jivo_onMessageReceived?: () => void;
    jivo_onChangeState?: (state: string) => void;
  }
}

// =========================================================================
// 1. REGRAS DE EXIBIÇÃO POR ROTAS (Lugares Específicos)
// =========================================================================

/**
 * Páginas onde o widget do JivoChat pode aparecer de forma automática/visível.
 * O usuário pode expandir essa lista adicionando novas páginas quando desejar.
 */
export const JIVO_ALLOWED_PAGES: string[] = [
  '/faq',          // Central de Ajuda & FAQ principal
  '/client/faq',   // Central de Ajuda do cliente
];

/**
 * Prefixos de rotas onde o widget do JivoChat é ESTRITAMENTE BLOQUEADO
 * para não poluir telas de trabalho ou conflitar com o chat do vendedor/WhatsApp.
 */
export const JIVO_BLOCKED_PAGE_PREFIXES: string[] = [
  '/admin',            // Painel administrativo, estoque, produtos e conversas do vendedor
  '/client/vendedor',  // Loja do vendedor (já possui o chat WhatsApp exclusivo de pedidos personalizados)
  '/auth',             // Telas de login e cadastro
  '/client/carrinho',  // Checkout / Finalização de compra
];

/**
 * Verifica se uma rota está autorizada a exibir o widget flutuante do JivoChat
 */
export function isPageAllowedForJivo(pathname?: string | null): boolean {
  if (!pathname) return false;

  // 1. Bloqueio prioritário em rotas proibidas
  if (JIVO_BLOCKED_PAGE_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return false;
  }

  // 2. Autorização apenas em páginas específicas de suporte/FAQ
  return JIVO_ALLOWED_PAGES.some(
    (allowed) => pathname === allowed || pathname.startsWith(`${allowed}/`)
  );
}

// =========================================================================
// 2. ESTADO E CONTROLE DE EXIBIÇÃO
// =========================================================================

// Tempo de inatividade sem mensagens: 10 minutos (10 * 60 * 1000 ms = 600.000 ms)
export const CHAT_INACTIVITY_TIMEOUT_MS = 10 * 60 * 1000;

let inactivityTimer: NodeJS.Timeout | null = null;
let inactivityCallback: (() => void) | null = null;

// Flag que registra se a abertura foi disparada manualmente pelo clique do usuário
let userManuallyOpenedChat = false;

export function isUserManuallyOpenedChat(): boolean {
  return userManuallyOpenedChat;
}

export function setUserManuallyOpenedChat(value: boolean): void {
  userManuallyOpenedChat = value;
}

// Identificador do estilo CSS injetado para ocultar completamente a barra inferior do JivoChat
const HIDE_STYLE_ID = 'jivo-hide-style';
let isHidingWidget = false;

/**
 * Verifica se a barra do JivoChat está oculta
 */
export function isJivoWidgetBarHidden(): boolean {
  if (typeof window === 'undefined') return false;
  return !!document.getElementById(HIDE_STYLE_ID);
}

/**
 * Fecha/oculta completamente os elementos do JivoChat no canto da tela
 */
export function hideJivoWidgetBar(): void {
  if (typeof window === 'undefined') return;

  // Evita reentrância e recursão infinita caso close() dispare onClose / onChangeState
  if (isHidingWidget) return;
  isHidingWidget = true;

  try {
    let styleEl = document.getElementById(HIDE_STYLE_ID) as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = HIDE_STYLE_ID;
      styleEl.innerHTML = `
        jdiv,
        #jivo_container,
        #jivo-iframe-container,
        [id^="jivo_"],
        [id^="jivo-"],
        iframe[src*="jivosite"],
        iframe[src*="jivochat"],
        .jivo-widget,
        .jivo-iframe-container {
          display: none !important;
          visibility: hidden !important;
          opacity: 0 !important;
          pointer-events: none !important;
        }
      `;
      document.head.appendChild(styleEl);
    }

    // Fecha a janela caso esteja aberta
    if (window.jivo_api && typeof window.jivo_api.close === 'function') {
      try {
        window.jivo_api.close();
      } catch { }
    }

    // Força display none direto em nós já existentes no DOM
    try {
      const nodes = document.querySelectorAll(
        'jdiv, #jivo_container, #jivo-iframe-container, [id^="jivo_"], [id^="jivo-"], iframe[src*="jivosite"], iframe[src*="jivochat"]'
      );
      nodes.forEach((node) => {
        (node as HTMLElement).style.setProperty('display', 'none', 'important');
      });
    } catch { }

    window.dispatchEvent(
      new CustomEvent('jivo:bar_visibility', {
        detail: { visible: false, timestamp: Date.now() },
      })
    );
  } finally {
    isHidingWidget = false;
  }
}

/**
 * Reexibe a barra do JivoChat no canto inferior da tela
 */
export function showJivoWidgetBar(): void {
  if (typeof window === 'undefined') return;

  const styleEl = document.getElementById(HIDE_STYLE_ID);
  if (styleEl) {
    styleEl.remove();
  }

  try {
    const nodes = document.querySelectorAll(
      'jdiv, #jivo_container, #jivo-iframe-container, [id^="jivo_"], [id^="jivo-"], iframe[src*="jivosite"], iframe[src*="jivochat"]'
    );
    nodes.forEach((node) => {
      (node as HTMLElement).style.removeProperty('display');
    });
  } catch { }

  window.dispatchEvent(
    new CustomEvent('jivo:bar_visibility', {
      detail: { visible: true, timestamp: Date.now() },
    })
  );
}

/**
 * Alterna a exibição da barra do chat no canto inferior
 */
export function toggleJivoWidgetBar(): boolean {
  if (isJivoWidgetBarHidden()) {
    showJivoWidgetBar();
    return true;
  } else {
    hideJivoWidgetBar();
    return false;
  }
}

/**
 * Abre programaticamente a janela do JivoChat para o usuário (por clique de botão)
 */
export function openJivoChat(): boolean {
  if (typeof window === 'undefined') return false;

  userManuallyOpenedChat = true;
  showJivoWidgetBar();
  recordJivoActivity();

  if (window.jivo_api && typeof window.jivo_api.open === 'function') {
    window.jivo_api.open();
    return true;
  }

  // Tenta abrir assim que a API terminar de carregar
  let attempts = 0;
  const timer = setInterval(() => {
    attempts++;
    if (window.jivo_api && typeof window.jivo_api.open === 'function') {
      window.jivo_api.open();
      recordJivoActivity();
      clearInterval(timer);
    } else if (attempts > 15) {
      clearInterval(timer);
    }
  }, 300);

  return false;
}

/**
 * Fecha/minimiza programaticamente a janela do JivoChat
 */
export function closeJivoChat(): boolean {
  if (typeof window === 'undefined') return false;

  userManuallyOpenedChat = false;

  if (window.jivo_api && typeof window.jivo_api.close === 'function') {
    try {
      window.jivo_api.close();
    } catch (e) {
      console.warn('Erro ao fechar JivoChat:', e);
    }
  }

  // Se estiver fora das páginas específicas autorizadas, oculta imediatamente
  if (!isPageAllowedForJivo(window.location.pathname)) {
    hideJivoWidgetBar();
  }

  return true;
}

// =========================================================================
// 3. INATIVIDADE E ANTI-POPUPS INDESEJADOS
// =========================================================================

export function terminateJivoConversationDueToInactivity(): void {
  if (typeof window === 'undefined') return;

  console.info('⏰ [JivoChat] 10 minutos sem mensagens. Fechando chat por inatividade.');

  userManuallyOpenedChat = false;
  hideJivoWidgetBar();

  if (window.jivo_api && typeof window.jivo_api.clearHistory === 'function') {
    try {
      window.jivo_api.clearHistory();
    } catch { }
  }

  stopJivoInactivityTimer();

  window.dispatchEvent(
    new CustomEvent('jivo:inactivity_timeout', {
      detail: {
        timeoutMinutes: 10,
        timestamp: Date.now(),
      },
    })
  );

  if (inactivityCallback) {
    try {
      inactivityCallback();
    } catch (e) {
      console.error('Erro no callback de inatividade do JivoChat:', e);
    }
  }
}

export function recordJivoActivity(): void {
  if (typeof window === 'undefined') return;

  if (inactivityTimer) {
    clearTimeout(inactivityTimer);
  }

  inactivityTimer = setTimeout(() => {
    terminateJivoConversationDueToInactivity();
  }, CHAT_INACTIVITY_TIMEOUT_MS);
}

export function stopJivoInactivityTimer(): void {
  if (inactivityTimer) {
    clearTimeout(inactivityTimer);
    inactivityTimer = null;
  }
}

/**
 * Configura os ouvintes do JivoChat e bloqueia convites automáticos indesejados
 */
export function setupJivoInactivityManager(onTimeout?: () => void): () => void {
  if (typeof window === 'undefined') return () => { };

  inactivityCallback = onTimeout || null;

  // Garante idioma em português
  if (typeof window.jivo_config === 'undefined') {
    window.jivo_config = { lang: 'pt' };
  } else {
    window.jivo_config.lang = 'pt';
  }

  const prevOnOpen = window.jivo_onOpen;
  const prevOnClose = window.jivo_onClose;
  const prevOnChangeState = window.jivo_onChangeState;
  const prevOnMessageSent = window.jivo_onMessageSent;
  const prevOnMessageReceived = window.jivo_onMessageReceived;

  // Callback ao abrir
  window.jivo_onOpen = () => {
    recordJivoActivity();
    if (typeof prevOnOpen === 'function') prevOnOpen();
  };

  // Callback ao fechar
  window.jivo_onClose = () => {
    userManuallyOpenedChat = false;
    // Se a rota não for permitida, re-oculta a barra para não ficar sobrando na tela
    if (!isPageAllowedForJivo(window.location.pathname)) {
      hideJivoWidgetBar();
    }
    if (typeof prevOnClose === 'function') prevOnClose();
  };

  // Intercepta mudanças de estado (ex: convites automáticos do Jivo)
  window.jivo_onChangeState = (state: string) => {
    const isAllowed = isPageAllowedForJivo(window.location.pathname);

    // Se o Jivo disparar abertura proativa automática fora das páginas permitidas:
    if (state === 'chat' && !userManuallyOpenedChat && !isAllowed) {
      console.info('🛡️ [JivoChat] Convite proativo bloqueado automaticamente fora dos locais específicos.');
      if (window.jivo_api && typeof window.jivo_api.close === 'function') {
        try {
          window.jivo_api.close();
        } catch { }
      }
      hideJivoWidgetBar();
      return;
    }

    if (state === 'chat') {
      recordJivoActivity();
    }

    if (typeof prevOnChangeState === 'function') prevOnChangeState(state);
  };

  // Mensagens enviadas
  window.jivo_onMessageSent = () => {
    recordJivoActivity();
    if (typeof prevOnMessageSent === 'function') prevOnMessageSent();
  };

  // Mensagens recebidas
  window.jivo_onMessageReceived = () => {
    recordJivoActivity();
    if (typeof prevOnMessageReceived === 'function') prevOnMessageReceived();
  };

  // Eventos postMessage dos iframes do Jivo
  const handlePostMessage = (event: MessageEvent) => {
    if (
      event.origin &&
      (event.origin.includes('jivosite.com') ||
        event.origin.includes('jivo.ru') ||
        event.origin.includes('jivochat.com'))
    ) {
      recordJivoActivity();
    }
  };

  window.addEventListener('message', handlePostMessage);

  return () => {
    stopJivoInactivityTimer();
    window.removeEventListener('message', handlePostMessage);
  };
}

// =========================================================================
// 4. SINCRONIZAÇÃO DE INFORMAÇÕES EM PORTUGUÊS
// =========================================================================

export interface JivoUserInfo {
  name: string;
  email?: string;
  phone?: string;
  description?: string;
  userId?: number;
  role?: string;
}

/**
 * Define e sincroniza as informações do usuário/visitante no JivoChat 100% em Português
 */
export function syncJivoUserInfo(userInfo: JivoUserInfo) {
  if (typeof window === 'undefined') return;

  const safeName = userInfo.name?.trim() || 'Cliente da Plataforma';
  const safeEmail = userInfo.email?.trim() || '';
  const currentPath = window.location.pathname || '/';

  const roleLabel =
    userInfo.role === 'creator'
      ? 'Criador UGC / Vendedor'
      : userInfo.role === 'admin'
        ? 'Administrador'
        : userInfo.userId
          ? 'Comprador / Cliente'
          : 'Visitante';

  const descriptionText =
    userInfo.description ||
    `ID: ${userInfo.userId || 'Visitante'} | Perfil: ${roleLabel} | Idioma: Português (Brasil) | Página Atual: ${currentPath}`;

  // 1. Dados cadastrais do contato
  if (window.jivo_api && typeof window.jivo_api.setContactInfo === 'function') {
    try {
      window.jivo_api.setContactInfo({
        name: safeName,
        email: safeEmail,
        phone: userInfo.phone || '',
        description: descriptionText,
      });
    } catch (e) {
      console.warn('Erro ao sincronizar dados com JivoChat:', e);
    }
  }

  // 2. Metadados contextuais adicionais (formato oficial JivoChat: title e content)
  if (window.jivo_api && typeof window.jivo_api.setCustomData === 'function') {
    try {
      window.jivo_api.setCustomData([
        { title: 'Idioma', content: 'Português (Brasil)' },
        { title: 'Perfil', content: roleLabel },
        { title: 'Status', content: userInfo.userId ? 'Usuário Conectado' : 'Visitante' },
        { title: 'Página de Atendimento', content: currentPath },
        { title: 'Plataforma', content: 'Marketplace UGC' },
      ]);
    } catch { }
  }
}
