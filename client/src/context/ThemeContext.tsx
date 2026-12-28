import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';

type StoredScheme = 'light' | 'dark' | null;

interface ThemeContextValue {
  resolvedTheme: 'light' | 'dark';
  storedScheme: StoredScheme;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function getSystemScheme(): 'light' | 'dark' {
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

function readStoredScheme(): StoredScheme {
  try {
    const val = localStorage.getItem('color-scheme');
    return val === 'light' || val === 'dark' ? val : null;
  } catch {
    return null;
  }
}

function applyScheme(stored: StoredScheme): 'light' | 'dark' {
  const resolved = stored ?? getSystemScheme();
  const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  if (meta) {
    meta.content = stored ?? 'light dark';
  }
  document.documentElement.classList.toggle('dark', resolved === 'dark');
  return resolved;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [storedScheme, setStoredScheme] = useState<StoredScheme>(() => readStoredScheme());
  const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark'>(() =>
    applyScheme(readStoredScheme())
  );

  useEffect(() => {
    setResolvedTheme(applyScheme(storedScheme));
  }, [storedScheme]);

  useEffect(() => {
    const media = window.matchMedia?.('(prefers-color-scheme: dark)');
    const onMediaChange = () => {
      // Do not clear stored override when system changes; only update if following system
      if (!readStoredScheme()) {
        setResolvedTheme(applyScheme(null));
      }
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'color-scheme') {
        const next = e.newValue === 'light' || e.newValue === 'dark' ? e.newValue : null;
        setStoredScheme(next);
      }
    };
    media?.addEventListener('change', onMediaChange);
    window.addEventListener('storage', onStorage);
    return () => {
      media?.removeEventListener('change', onMediaChange);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const toggleTheme = useCallback(() => {
    const currentRendered = storedScheme ?? getSystemScheme();
    const target: 'light' | 'dark' = currentRendered === 'dark' ? 'light' : 'dark';
    const system = getSystemScheme();

    try {
      if (target === system) {
        localStorage.removeItem('color-scheme');
        setStoredScheme(null);
      } else {
        localStorage.setItem('color-scheme', target);
        setStoredScheme(target);
      }
    } catch {
      setStoredScheme(target);
    }
  }, [storedScheme]);

  return (
    <ThemeContext.Provider value={{ resolvedTheme, storedScheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
