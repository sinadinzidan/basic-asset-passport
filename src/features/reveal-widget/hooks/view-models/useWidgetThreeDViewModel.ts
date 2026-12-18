import { createContext, useContext } from 'react';

import { isMockMode } from '../../../../constants/env';

const defaultDeps = { isMockMode };

export type UseWidgetThreeDViewModelContextType = typeof defaultDeps;
export const UseWidgetThreeDViewModelContext =
  createContext<UseWidgetThreeDViewModelContextType>(defaultDeps);

export function useWidgetThreeDViewModel() {
  const { isMockMode: isInMockMode } = useContext(UseWidgetThreeDViewModelContext);

  return { canUseWidgetEngine: !isInMockMode };
}
