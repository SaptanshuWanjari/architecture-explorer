import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface AppState {
  data: any | null;
  selectedNodeId: string | null;
  searchQuery: string;
  riskThreshold: number;
  expandedSubsystems: string[];
  
  setData: (data: any) => void;
  setSelectedNodeId: (id: string | null) => void;
  setSearchQuery: (query: string) => void;
  setRiskThreshold: (threshold: number) => void;
  toggleSubsystem: (subsystem: string) => void;
}

export const useStore = create<AppState>()(
  persist(
    (set) => ({
      data: null,
      selectedNodeId: null,
      searchQuery: '',
      riskThreshold: 0,
      expandedSubsystems: [],

      setData: (data) => set({ data }),
      setSelectedNodeId: (selectedNodeId) => set({ selectedNodeId }),
      setSearchQuery: (searchQuery) => set({ searchQuery }),
      setRiskThreshold: (riskThreshold) => set({ riskThreshold }),
      toggleSubsystem: (sub) =>
        set((state) => ({
          expandedSubsystems: state.expandedSubsystems.includes(sub)
            ? state.expandedSubsystems.filter((s) => s !== sub)
            : [...state.expandedSubsystems, sub],
        })),
    }),
    {
      name: 'architecture-explorer-storage',
      partialize: (state) => ({
        selectedNodeId: state.selectedNodeId,
        searchQuery: state.searchQuery,
        riskThreshold: state.riskThreshold,
        expandedSubsystems: state.expandedSubsystems,
      }),
    }
  )
);
