import { useCallback, useEffect, useState } from "react";

export type CartItem = { id: string; size?: string; color?: string; qty: number };
const KEY = "onikaze_cart_v1";
const EVT = `cart:${KEY}`;

function read(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(parsed) ? (parsed as CartItem[]).filter((x) => x && typeof x.id === "string") : [];
  } catch {
    return [];
  }
}

export function useCart() {
  const [items, setItems] = useState<CartItem[]>([]);
  useEffect(() => {
    setItems(read());
    const on = () => setItems(read());
    window.addEventListener("storage", on);
    window.addEventListener(EVT, on);
    return () => {
      window.removeEventListener("storage", on);
      window.removeEventListener(EVT, on);
    };
  }, []);
  const persist = useCallback((next: CartItem[]) => {
    localStorage.setItem(KEY, JSON.stringify(next));
    setItems(next);
    window.dispatchEvent(new Event(EVT));
  }, []);
  const add = useCallback(
    (item: { id: string; size?: string; color?: string }) => {
      const next = read();
      const idx = next.findIndex((x) => x.id === item.id && (x.size ?? "") === (item.size ?? "") && (x.color ?? "") === (item.color ?? ""));
      const cur = idx >= 0 ? next[idx] : undefined;
      if (cur) next[idx] = { ...cur, qty: cur.qty + 1 };
      else next.unshift({ ...item, qty: 1 });
      persist(next.slice(0, 200));
    },
    [persist],
  );
  const setQty = useCallback(
    (index: number, qty: number) => {
      const next = read();
      const cur = next[index];
      if (!cur) return;
      if (qty <= 0) persist(next.filter((_, i) => i !== index));
      else {
        next[index] = { ...cur, qty };
        persist(next);
      }
    },
    [persist],
  );
  const clear = useCallback(() => persist([]), [persist]);
  return { items, add, setQty, clear, count: items.reduce((s, x) => s + x.qty, 0) };
}
