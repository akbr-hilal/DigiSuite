import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { PosProductItem, PosCustomerItem, PosShiftLogItem } from '@/services/api/digipos-api';

export interface SelectedModifier {
  groupId?: string;
  groupName: string;
  optionId?: string;
  name: string;
  priceDelta: number;
}

export interface CartItem {
  cartItemId: string;
  product: PosProductItem;
  quantity: number;
  selectedModifiers?: SelectedModifier[];
  unitPrice: number;
  notes?: string;
}

export interface HeldCart {
  id: string;
  heldAt: string;
  referenceName: string;
  customer: PosCustomerItem | null;
  tableId?: string;
  tableName?: string;
  orderType: string;
  cart: CartItem[];
  discountAmount: number;
  notes?: string;
}

interface PosState {
  cart: CartItem[];
  heldCarts: HeldCart[];
  selectedCategory: string | null;
  searchQuery: string;
  selectedCustomer: PosCustomerItem | null;
  discountAmount: number;
  activeShift: PosShiftLogItem | null;
  paymentMethod: 'CASH' | 'QRIS' | 'TRANSFER' | 'DEBT' | 'SPLIT';

  // Actions
  addToCart: (
    product: PosProductItem,
    selectedModifiers?: SelectedModifier[],
    quantity?: number,
    notes?: string,
  ) => void;
  removeFromCart: (cartItemId: string) => void;
  updateQuantity: (cartItemId: string, quantity: number) => void;
  updateNotes: (cartItemId: string, notes: string) => void;
  clearCart: () => void;

  // Held Cart Actions
  holdCurrentCart: (
    referenceName?: string,
    orderType?: string,
    tableId?: string,
    tableName?: string,
  ) => boolean;
  recallHeldCart: (heldCartId: string) => HeldCart | null;
  deleteHeldCart: (heldCartId: string) => void;

  setSelectedCategory: (categoryId: string | null) => void;
  setSearchQuery: (query: string) => void;
  setSelectedCustomer: (customer: PosCustomerItem | null) => void;
  setDiscountAmount: (amount: number) => void;
  setActiveShift: (shift: PosShiftLogItem | null) => void;
  setPaymentMethod: (method: 'CASH' | 'QRIS' | 'TRANSFER' | 'DEBT' | 'SPLIT') => void;
}

export const usePosStore = create<PosState>()(
  persist(
    (set, get) => ({
      cart: [],
      heldCarts: [],
      selectedCategory: null,
      searchQuery: '',
      selectedCustomer: null,
      discountAmount: 0,
      activeShift: null,
      paymentMethod: 'CASH',

      addToCart: (product, selectedModifiers = [], quantity = 1, notes = '') =>
        set((state) => {
          const modifierKey = selectedModifiers
            .map((m) => m.optionId || m.name)
            .sort()
            .join('-');
          const cartItemId = modifierKey ? `${product.id}-${modifierKey}` : product.id;

          const deltaSum = selectedModifiers.reduce((acc, curr) => acc + Number(curr.priceDelta || 0), 0);
          const unitPrice = Number(product.price || 0) + deltaSum;

          const existing = state.cart.find((item) => item.cartItemId === cartItemId);
          if (existing) {
            return {
              cart: state.cart.map((item) =>
                item.cartItemId === cartItemId
                  ? { ...item, quantity: item.quantity + quantity }
                  : item
              ),
            };
          }
          return {
            cart: [
              ...state.cart,
              {
                cartItemId,
                product,
                quantity,
                selectedModifiers,
                unitPrice,
                notes,
              },
            ],
          };
        }),

      removeFromCart: (cartItemId) =>
        set((state) => ({
          cart: state.cart.filter((item) => item.cartItemId !== cartItemId),
        })),

      updateQuantity: (cartItemId, quantity) =>
        set((state) => {
          if (quantity <= 0) {
            return { cart: state.cart.filter((item) => item.cartItemId !== cartItemId) };
          }
          return {
            cart: state.cart.map((item) =>
              item.cartItemId === cartItemId ? { ...item, quantity } : item
            ),
          };
        }),

      updateNotes: (cartItemId, notes) =>
        set((state) => ({
          cart: state.cart.map((item) =>
            item.cartItemId === cartItemId ? { ...item, notes } : item
          ),
        })),

      clearCart: () =>
        set({
          cart: [],
          selectedCustomer: null,
          discountAmount: 0,
          paymentMethod: 'CASH',
        }),

      holdCurrentCart: (referenceName = '', orderType = 'DINE_IN', tableId = '', tableName = '') => {
        const state = get();
        if (state.cart.length === 0) return false;

        const heldItem: HeldCart = {
          id: `HOLD-${Date.now()}`,
          heldAt: new Date().toISOString(),
          referenceName: referenceName || state.selectedCustomer?.name || tableName || `Antrean #${state.heldCarts.length + 1}`,
          customer: state.selectedCustomer,
          tableId,
          tableName,
          orderType: orderType as any,
          cart: [...state.cart],
          discountAmount: state.discountAmount,
        };

        set((s) => ({
          heldCarts: [heldItem, ...s.heldCarts],
          cart: [],
          selectedCustomer: null,
          discountAmount: 0,
          paymentMethod: 'CASH',
        }));

        return true;
      },

      recallHeldCart: (heldCartId: string) => {
        const state = get();
        const target = state.heldCarts.find((h) => h.id === heldCartId);
        if (!target) return null;

        set((s) => ({
          cart: target.cart,
          selectedCustomer: target.customer,
          discountAmount: target.discountAmount,
          heldCarts: s.heldCarts.filter((h) => h.id !== heldCartId),
        }));

        return target;
      },

      deleteHeldCart: (heldCartId: string) =>
        set((state) => ({
          heldCarts: state.heldCarts.filter((h) => h.id !== heldCartId),
        })),

      setSelectedCategory: (categoryId) => set({ selectedCategory: categoryId }),
      setSearchQuery: (query) => set({ searchQuery: query }),
      setSelectedCustomer: (customer) => set({ selectedCustomer: customer }),
      setDiscountAmount: (amount) => set({ discountAmount: amount }),
      setActiveShift: (shift) => set({ activeShift: shift }),
      setPaymentMethod: (method) => set({ paymentMethod: method }),
    }),
    {
      name: 'digipos-store-v1',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        cart: state.cart,
        heldCarts: state.heldCarts,
        discountAmount: state.discountAmount,
        selectedCustomer: state.selectedCustomer,
      }),
    }
  )
);
