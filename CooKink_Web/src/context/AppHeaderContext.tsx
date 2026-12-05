import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

export type AppHeaderConfig = {
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
  showDefaultActions?: boolean;
  defaultActionsMode?: 'full' | 'assistant-only' | 'none';
  hideBackButton?: boolean;
  hideSearch?: boolean;
  showAvatar?: boolean;
};

const DEFAULT_HEADER_CONFIG: AppHeaderConfig = {
  title: '',
  subtitle: '',
  actions: null,
  showDefaultActions: true,
  defaultActionsMode: 'full',
  hideBackButton: false,
  hideSearch: false,
  showAvatar: false,
};

type AppHeaderContextValue = {
  config: AppHeaderConfig;
  setHeaderConfig: (next: AppHeaderConfig) => void;
  resetHeaderConfig: () => void;
};

const AppHeaderContext = createContext<AppHeaderContextValue | null>(null);

export const AppHeaderProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [config, setConfig] = useState<AppHeaderConfig>(DEFAULT_HEADER_CONFIG);

  const setHeaderConfig = useCallback((next: AppHeaderConfig) => {
    setConfig({
      ...DEFAULT_HEADER_CONFIG,
      ...next,
    });
  }, []);

  const resetHeaderConfig = useCallback(() => {
    setConfig(DEFAULT_HEADER_CONFIG);
  }, []);

  const value = useMemo(
    () => ({
      config,
      setHeaderConfig,
      resetHeaderConfig,
    }),
    [config, resetHeaderConfig, setHeaderConfig],
  );

  return <AppHeaderContext.Provider value={value}>{children}</AppHeaderContext.Provider>;
};

export const useAppHeaderContext = () => {
  const context = useContext(AppHeaderContext);
  if (!context) {
    throw new Error('useAppHeaderContext must be used within AppHeaderProvider');
  }
  return context;
};
