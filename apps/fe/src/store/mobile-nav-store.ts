import { create } from 'zustand';

interface MobileNavState {
  isOpen: boolean;
  openMobileNav: () => void;
  closeMobileNav: () => void;
  toggleMobileNav: () => void;
}

export const useMobileNavStore = create<MobileNavState>((set) => ({
  isOpen: false,
  openMobileNav: () => set({ isOpen: true }),
  closeMobileNav: () => set({ isOpen: false }),
  toggleMobileNav: () => set((state) => ({ isOpen: !state.isOpen })),
}));
