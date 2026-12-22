'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';

export type SiteTheme = 'obsidian' | 'light';

interface ThemeContextValue {
  theme: SiteTheme;
  isObsidian: boolean;
  setTheme: (next: SiteTheme) => void;
  toggleTheme: () => void;
}

const STORAGE_KEY = 'lexipeak_site_theme';

const ThemeContext = createContext<ThemeContextValue>({
  theme: 'obsidian',
  isObsidian: true,
  setTheme: () => {},
  toggleTheme: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<SiteTheme>('obsidian');

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === 'light' || saved === 'obsidian') {
        setThemeState(saved);
        document.documentElement.setAttribute('data-site-theme', saved);
      } else {
        document.documentElement.setAttribute('data-site-theme', 'obsidian');
      }
    } catch {
      document.documentElement.setAttribute('data-site-theme', 'obsidian');
    }
  }, []);

  const setTheme = (next: SiteTheme) => {
    setThemeState(next);
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-site-theme', next);
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {}
  };

  const toggleTheme = () => {
    setTheme(theme === 'obsidian' ? 'light' : 'obsidian');
  };

  return (
    <ThemeContext.Provider
      value={{
        theme,
        isObsidian: theme === 'obsidian',
        setTheme,
        toggleTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useSiteTheme() {
  return useContext(ThemeContext);
}
