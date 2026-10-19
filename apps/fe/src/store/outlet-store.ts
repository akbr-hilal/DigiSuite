import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { OutletItem } from '@/services/api/outlet-api';

interface OutletState {
  outlets: OutletItem[];
  activeOutlet: OutletItem | null;
  maxOutlets: number;
  setOutlets: (outlets: OutletItem[], maxOutlets?: number) => void;
  setActiveOutlet: (outlet: OutletItem | null) => void;
}

export const useOutletStore = create<OutletState>()(
  persist(
    (set) => ({
      outlets: [],
      activeOutlet: null,
      maxOutlets: 5,

      setOutlets: (outlets, maxOutlets = 5) => {
        set((state) => {
          // If activeOutlet is 'ALL' or valid active outlet in list, keep it. Otherwise default to main active
          let nextActive = state.activeOutlet;
          if (nextActive?.id === 'ALL') {
            return { outlets, maxOutlets, activeOutlet: nextActive };
          }
          if (!nextActive || !outlets.some((o) => o.id === nextActive?.id && o.isActive)) {
            nextActive = outlets.find((o) => o.isMain && o.isActive) || outlets.find((o) => o.isActive) || outlets[0] || null;
          }
          return { outlets, maxOutlets, activeOutlet: nextActive };
        });
      },

      setActiveOutlet: (outlet) => set({ activeOutlet: outlet }),
    }),
    {
      name: 'digisuite_tenant_active_outlet',
    }
  )
);
