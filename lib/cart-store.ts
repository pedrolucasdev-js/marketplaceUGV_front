import type { Product } from './api';

interface CartItem {
  product: Product;
  quantity: number;
}

const STORAGE_KEY = 'ugc_user_cart';
const EMPTY_CART: readonly CartItem[] = [];
const listeners = new Set<() => void>();
let savedValue: string | null = null;
let items = EMPTY_CART;

function publish() {
  listeners.forEach((listener) => listener());
}

function onStorage(event: StorageEvent) {
  if (event.storageArea === window.localStorage && (event.key === STORAGE_KEY || event.key === null)) {
    publish();
  }
}

function getSnapshot() {
  if (typeof window === 'undefined') return EMPTY_CART;

  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    if (value === savedValue) return items;

    savedValue = value;
    items = EMPTY_CART;
    const parsed: unknown = value === null ? null : JSON.parse(value);
    if (Array.isArray(parsed)) {
      items = parsed.flatMap((item: CartItem | null) => {
        const id = item?.product?.item_id;
        if (!item || typeof id !== 'number' || !Number.isSafeInteger(id) || id <= 0) return [];

        return [{ product: item.product, quantity: 1 }];
      });
    }
  } catch {
    // Keep the current snapshot when storage is unavailable.
  }

  return items;
}

function save(nextItems: readonly CartItem[]) {
  if (nextItems.length === 0) {
    window.localStorage.removeItem(STORAGE_KEY);
    savedValue = null;
  } else {
    const value = JSON.stringify(nextItems);
    window.localStorage.setItem(STORAGE_KEY, value);
    savedValue = value;
  }
  items = nextItems.length === 0 ? EMPTY_CART : nextItems;
  publish();
}

export const cartStore = {
  getSnapshot,
  getServerSnapshot: () => EMPTY_CART,

  subscribe(listener: () => void) {
    if (listeners.size === 0) window.addEventListener('storage', onStorage);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
      if (listeners.size === 0) window.removeEventListener('storage', onStorage);
    };
  },

  add(product: Product) {
    if (product.status !== 'published') throw new Error('Este item está indisponível.');
    const currentItems = getSnapshot();
    if (currentItems.some(item => item.product.item_id === product.item_id)) return;
    save([...currentItems, { product, quantity: 1 }]);
  },

  remove(itemIds: readonly number[]) {
    if (itemIds.length === 0) return;
    const ids = new Set(itemIds);
    save(getSnapshot().filter((item) => !ids.has(item.product.item_id)));
  },

  clear() {
    save(EMPTY_CART);
  },
};
