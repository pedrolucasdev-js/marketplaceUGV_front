'use client';

import { useSyncExternalStore } from 'react';
import { cartStore } from '@/lib/cart-store';

export function useCart() {
  const items = useSyncExternalStore(cartStore.subscribe, cartStore.getSnapshot, cartStore.getServerSnapshot);

  return {
    items,
    count: items.reduce((total, item) => total + item.quantity, 0),
    subtotal: items.reduce((total, item) => total + (Number(item.product.price) || 0) * item.quantity, 0),
  };
}
