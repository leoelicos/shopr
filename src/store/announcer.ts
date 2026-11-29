import { create } from 'zustand';

type AnnouncerState = { message: string; nonce: number; announce: (message: string) => void };

/** Messages for the polite live region (cart updates, filter results, etc). */
export const useAnnouncer = create<AnnouncerState>()((set) => ({
  message: '',
  nonce: 0,
  announce: (message) => set((s) => ({ message, nonce: s.nonce + 1 })),
}));

export const announce = (message: string) => useAnnouncer.getState().announce(message);
