"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

/**
 * Display preferences, kept per device (like the theme): you may want the details
 * on the PC and a compact list on the phone.
 */
interface DisplayState {
  navCollapsed: boolean;
  chantierHidden: boolean;
  /** Repetition frequency and note marker under each task. */
  showTaskDetails: boolean;
  searchOpen: boolean;
  toggleNav(): void;
  toggleChantier(): void;
  setShowTaskDetails(value: boolean): void;
  setSearchOpen(open: boolean): void;
}

export const useDisplayStore = create<DisplayState>()(
  persist(
    (set) => ({
      navCollapsed: false,
      chantierHidden: false,
      showTaskDetails: true,
      searchOpen: false,
      toggleNav: () => set((s) => ({ navCollapsed: !s.navCollapsed })),
      toggleChantier: () => set((s) => ({ chantierHidden: !s.chantierHidden })),
      setShowTaskDetails: (showTaskDetails) => set({ showTaskDetails }),
      setSearchOpen: (searchOpen) => set({ searchOpen }),
    }),
    {
      name: "hoverflow:display:v1",
      storage: createJSONStorage(() => localStorage),
      partialize: ({ navCollapsed, chantierHidden, showTaskDetails }) => ({
        navCollapsed,
        chantierHidden,
        showTaskDetails,
      }),
      // Read after mount so the server-rendered shell and the first client render match.
      skipHydration: true,
    },
  ),
);
