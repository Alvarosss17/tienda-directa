import { create } from 'zustand';

// Types
export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
  // other fields...
}

export interface CartItem extends Product {
  quantity: number;
}

export interface StoreState {
  products: Product[];
  cart: CartItem[];
  user: any; // placeholder for user data
  setProducts: (products: Product[]) => void;
  setCart: (cart: CartItem[]) => void;
  setUser: (user: any) => void;
  addToCart: (product: Product, quantity?: number) => void;
  removeFromCart: (productId: string) => void;
  updateCartQuantity: (productId: string, quantity: number) => void;
}

export const useStore = create<StoreState>((set, get) => ({
  products: [],
  cart: [],
  user: null,

  setProducts: (products) => set({ products }),
  setCart: (cart) => set({ cart }),
  setUser: (user) => set({ user }),

  addToCart: (product, quantity = 1) => {
    const cart = get().cart;
    const existing = cart.find((item) => item.id === product.id);
    if (existing) {
      setCart(
        cart.map((item) =>
          item.id === product.id ? { ...item, quantity: item.quantity + quantity } : item
        )
      );
    } else {
      setCart([...cart, { ...product, quantity }]);
    }
  },

  removeFromCart: (productId) => {
    setCart(get().cart.filter((item) => item.id !== productId));
  },

  updateCartQuantity: (productId, quantity) => {
    setCart(
      get().cart.map((item) =>
        item.id === productId ? { ...item, quantity } : item
      )
    );
  },
}));