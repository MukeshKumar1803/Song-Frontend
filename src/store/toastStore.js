import { create } from "zustand";

const MAX_TOASTS = 4;
const DEFAULT_DURATION = 3200;
const timers = new Map();
let nextId = 0;

function clearTimer(id) {
  const timer = timers.get(id);
  if (timer) {
    clearTimeout(timer);
    timers.delete(id);
  }
}

export const useToastStore = create((set, get) => ({
  toasts: [],

  addToast: ({ type = "info", message, duration = DEFAULT_DURATION }) => {
    const text = typeof message === "string" ? message.trim() : "";
    if (!text) return null;

    // Refresh timer if an identical active toast is already visible
    const existing = get().toasts.find((t) => t.type === type && t.message === text);
    if (existing) {
      clearTimer(existing.id);
      if (duration > 0) {
        timers.set(existing.id, setTimeout(() => get().removeToast(existing.id), duration));
      }
      return existing.id;
    }

    const id = `toast-${Date.now()}-${++nextId}`;
    const current = get().toasts;
    const trimmed = current.length >= MAX_TOASTS ? current.slice(current.length - (MAX_TOASTS - 1)) : current;
    current.slice(0, Math.max(0, current.length - (MAX_TOASTS - 1))).forEach((t) => clearTimer(t.id));

    set({ toasts: [...trimmed, { id, type, message: text }] });

    if (duration > 0) {
      timers.set(id, setTimeout(() => get().removeToast(id), duration));
    }

    return id;
  },

  removeToast: (id) => {
    clearTimer(id);
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
  },
}));

export const toast = {
  success: (message, duration) => useToastStore.getState().addToast({ type: "success", message, duration }),
  error: (message, duration) => useToastStore.getState().addToast({ type: "error", message, duration }),
  info: (message, duration) => useToastStore.getState().addToast({ type: "info", message, duration }),
  dismiss: (id) => useToastStore.getState().removeToast(id),
};
