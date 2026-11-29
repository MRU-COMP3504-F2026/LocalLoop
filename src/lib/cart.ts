export type CartItem = {
  id: string;
  kind: "product" | "service";
  businessId: string;
  name: string;
  price: number;
  quantity: number;
  imageUrl: string;
};

const CART_KEY = "localloop-cart";
const CART_EVENT = "localloop-cart";

function notify() {
  window.dispatchEvent(new Event(CART_EVENT));
}

export function readCart(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const saved = JSON.parse(window.localStorage.getItem(CART_KEY) ?? "[]");
    if (!Array.isArray(saved)) return [];
    return saved.filter((item): item is CartItem => {
      return (
        item &&
        typeof item.id === "string" &&
        (item.kind === "product" || item.kind === "service") &&
        typeof item.name === "string" &&
        typeof item.price === "number" &&
        typeof item.quantity === "number"
      );
    });
  } catch {
    return [];
  }
}

function writeCart(items: CartItem[]) {
  window.localStorage.setItem(CART_KEY, JSON.stringify(items));
  notify();
}

export function cartCount(items = readCart()) {
  return items.reduce((total, item) => total + item.quantity, 0);
}

export function addToCart(item: Omit<CartItem, "quantity">) {
  const items = readCart();
  const existing = items.find((row) => row.id === item.id && row.kind === item.kind);
  if (existing) {
    existing.quantity += 1;
  } else {
    items.push({ ...item, quantity: 1 });
  }
  writeCart(items);
}

export function setCartQuantity(id: string, kind: CartItem["kind"], quantity: number) {
  const next = readCart()
    .map((item) => (item.id === id && item.kind === kind ? { ...item, quantity } : item))
    .filter((item) => item.quantity > 0);
  writeCart(next);
}

export function removeFromCart(id: string, kind: CartItem["kind"]) {
  writeCart(readCart().filter((item) => item.id !== id || item.kind !== kind));
}

export function subscribeToCart(onChange: () => void) {
  window.addEventListener(CART_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CART_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}
