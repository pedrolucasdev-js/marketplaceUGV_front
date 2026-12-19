'use client';

import Link from 'next/link';
import { TbMessage } from 'react-icons/tb';
import { useAuth } from '@/context/auth-context';
import { useChatInbox } from './chat-inbox';

export function ChatInboxLink({ seller = false }: { seller?: boolean }) {
  const { isAuthenticated } = useAuth();
  const { unread } = useChatInbox();
  if (!isAuthenticated) return null;
  const label = unread.size ? `Mensagens (${unread.size} conversas não lidas)` : 'Mensagens';

  return (
    <Link href={seller ? '/admin/conversas' : '/client/mensagens'} aria-label={label} title={label}
      className="relative inline-flex rounded-xl p-2 text-slate-700 hover:bg-slate-100 dark:text-zinc-300 dark:hover:bg-zinc-800">
      <TbMessage className="size-4" aria-hidden />
      {unread.size > 0 && <span aria-hidden className="absolute -top-1 -right-1 rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">{unread.size > 99 ? '99+' : unread.size}</span>}
    </Link>
  );
}
