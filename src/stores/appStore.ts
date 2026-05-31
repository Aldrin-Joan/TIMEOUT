import { create } from 'zustand';
import { getTodayStr, getWeekStartStr } from '../lib/formatters';

interface AppStore {
  // Date selection
  selectedDate: string;
  setSelectedDate: (date: string) => void;

  // Report range
  weekStart: string;
  setWeekStart: (date: string) => void;

  selectedYear: number;
  setSelectedYear: (year: number) => void;

  selectedMonth: number;
  setSelectedMonth: (month: number) => void;

  // Current tracking
  currentAppName: string | null;
  currentCategory: string | null;
  isIdle: boolean;
  setCurrentSession: (appName: string | null, category: string | null) => void;
  setIdle: (idle: boolean) => void;

  // Refresh trigger
  refreshKey: number;
  triggerRefresh: () => void;
}

export const useAppStore = create<AppStore>((set) => ({
  selectedDate: getTodayStr(),
  setSelectedDate: (date) => set({ selectedDate: date }),

  weekStart: getWeekStartStr(),
  setWeekStart: (date) => set({ weekStart: date }),

  selectedYear: new Date().getFullYear(),
  setSelectedYear: (year) => set({ selectedYear: year }),

  selectedMonth: new Date().getMonth() + 1,
  setSelectedMonth: (month) => set({ selectedMonth: month }),

  currentAppName: null,
  currentCategory: null,
  isIdle: false,
  setCurrentSession: (appName, category) =>
    set({ currentAppName: appName, currentCategory: category }),
  setIdle: (idle) => set({ isIdle: idle }),

  refreshKey: 0,
  triggerRefresh: () => set((s) => ({ refreshKey: s.refreshKey + 1 })),
}));
