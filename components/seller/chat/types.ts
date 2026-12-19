export type ChatMessageSenderRole = 'buyer' | 'seller';

export interface ChatAttachment {
  id: string;
  type: 'image' | 'file';
  url: string;
  name: string;
  format?: string;
  size?: number;
}

export interface CustomOrderProposal {
  id: string;
  title: string;
  category: string;
  description: string;
  budget: number;
  currency: string;
  deadlineDays: number;
  referenceImages: string[];
  paymentEnabled?: boolean;
  /** Taxa da plataforma cobrada no sinal (centavos); null enquanto o sinal não foi gerado. */
  platformFeeCents?: number | null;
  canManage?: boolean;
  /** Vendedor pode excluir: falso quando o sinal já foi pago. */
  canDelete?: boolean;
  status: 'delivered' | 'pending' | 'accepted' | 'in_progress' | 'balance_paid' | 'release_pending' | 'completed' | 'rejected';
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  localId?: string;
  conversationId: string;
  senderId: number;
  senderName: string;
  senderRole: ChatMessageSenderRole;
  text?: string;
  attachments?: ChatAttachment[];
  proposal?: CustomOrderProposal;
  reactions?: Array<{ emoji: string; count: number }>;
  createdAt: string;
}

export interface ChatConversation {
  id: string;
  sellerId: number;
  sellerName: string;
  sellerAvatar?: string;
  buyerId: number;
  buyerName: string;
  buyerAvatar?: string;
  updatedAt: string;
  lastMessage?: string;
}

export interface ChatConversationSummary {
  conversationId: string;
  clientId: number;
  clientName: string;
  clientAvatar?: string;
  sellerId: number;
  sellerName: string;
  sellerAvatar?: string;
  lastMessage: string;
  lastMessageAt: string;
  lastIncomingMessageId?: number;
  proposal?: CustomOrderProposal;
  unreadCount?: number;
}

