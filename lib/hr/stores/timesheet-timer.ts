"use client";

import { create } from "zustand";
import type { TimesheetSession } from "../types";

type TimerStore = {
  session: TimesheetSession | null;
  tick: number;
  setSession: (session: TimesheetSession | null) => void;
  incrementTick: () => void;
  reset: () => void;
};

export const useTimesheetTimer = create<TimerStore>((set) => ({
  session: null,
  tick: 0,
  setSession: (session) => set({ session, tick: 0 }),
  incrementTick: () => set((s) => ({ tick: s.tick + 1 })),
  reset: () => set({ session: null, tick: 0 }),
}));
