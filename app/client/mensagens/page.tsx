'use client';

import { useState } from 'react';
import { EcommerceNavbar } from '@/components/ecommerce-navbar';
import { useChatInbox } from '@/components/seller/chat/chat-inbox';
import { SellerCustomOrderChat } from '@/components/seller/chat/seller-custom-order-chat';
import { useAuth } from '@/context/auth-context';

export default function ClientMessagesPage() {
  const { user } = useAuth();
  const { conversations, unread, failed } = useChatInbox();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const inbox = conversations.filter(conversation => conversation.clientId === user?.user_id);
  const selected = inbox.find(conversation => conversation.conversationId === selectedId);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <EcommerceNavbar hideSubnav />
      <section className="mx-auto max-w-6xl px-4 py-8" aria-labelledby="messages-title">
        <h1 id="messages-title" className="mb-5 text-2xl font-bold">Mensagens</h1>
        {failed && <p role="status" className="mb-4 text-sm text-red-700">Falha ao sincronizar as conversas. Tentando novamente.</p>}
        <div className="grid gap-4 md:grid-cols-[18rem_minmax(0,1fr)]">
          <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3">
            {inbox.length === 0 && <p className="p-2 text-sm text-slate-600">Suas conversas com vendedores aparecem aqui.</p>}
            {inbox.map(conversation => (
              <button key={conversation.conversationId} type="button" aria-pressed={selectedId === conversation.conversationId}
                onClick={() => setSelectedId(conversation.conversationId)}
                className="flex w-full items-center gap-3 rounded-xl p-3 text-left hover:bg-slate-50 aria-pressed:bg-indigo-50">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{conversation.sellerName}</span>
                  <span className="block truncate text-xs text-slate-600">{conversation.lastMessage}</span>
                </span>
                {unread.has(conversation.conversationId) && <span className="size-2 shrink-0 rounded-full bg-indigo-600" role="img" aria-label="Não lida" />}
              </button>
            ))}
          </div>
          {selected && <SellerCustomOrderChat key={selected.conversationId} sellerId={selected.sellerId}
            sellerName={selected.sellerName} sellerAvatar={selected.sellerAvatar} embedded isOpen
            onOpen={() => setSelectedId(selected.conversationId)} onClose={() => setSelectedId(null)} />}
        </div>
      </section>
    </div>
  );
}
