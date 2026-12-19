'use client';

import { useState } from 'react';
import { resolveFileUrl } from '@/lib/api';

export function ChatAvatar({ url, name }: { url?: string | null; name?: string }) {
  const src = resolveFileUrl(url);
  const [failedSrc, setFailedSrc] = useState('');
  const initial = name?.trim()[0]?.toUpperCase() || '?';

  if (!src || src === failedSrc) {
    return <span aria-hidden className="grid size-full place-items-center text-sm font-bold">{initial}</span>;
  }

  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" className="size-full object-cover" onError={() => setFailedSrc(src)} />;
}
