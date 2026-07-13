import { createContext, useContext } from 'react';

// 'slow' = deliberately unoptimized components, 'fast' = optimized ones.
// Same features, same UX — only the performance techniques differ.
export type PerfMode = 'slow' | 'fast';

const PerfModeContext = createContext<PerfMode>('slow');

export const PerfModeProvider = PerfModeContext.Provider;

export function usePerfMode(): PerfMode {
  return useContext(PerfModeContext);
}
