"use client";

import { create } from "zustand";
import type { ISODate } from "@/lib/dates";

export interface EditorDefaults {
  title?: string;
  kind?: "oneoff" | "recurring";
  plannedDate?: ISODate | null;
  categoryId?: string | null;
}

interface UIState {
  /** `session` changes on every opening so the form starts from fresh values. */
  editor: { open: boolean; taskId: string | null; defaults: EditorDefaults; session: number };
  openEditor(taskId: string | null, defaults?: EditorDefaults): void;
  closeEditor(): void;
}

export const useUIStore = create<UIState>()((set) => ({
  editor: { open: false, taskId: null, defaults: {}, session: 0 },
  openEditor: (taskId, defaults = {}) =>
    set((s) => ({ editor: { open: true, taskId, defaults, session: s.editor.session + 1 } })),
  closeEditor: () => set((s) => ({ editor: { ...s.editor, open: false } })),
}));
