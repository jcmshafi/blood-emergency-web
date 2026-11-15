import { createStore } from "zustand/vanilla";

type SidebarState = {
  isOpen: boolean;
  setOpen: (open: boolean) => void;
};

/** Create per navigation instance. Never persist session or identity data here. */
export function createSidebarStore() {
  return createStore<SidebarState>()((set) => ({
    isOpen: false,
    setOpen: (isOpen) => set({ isOpen }),
  }));
}
