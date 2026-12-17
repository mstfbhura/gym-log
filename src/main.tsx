import '@astryxdesign/core/reset.css';
import '@astryxdesign/core/astryx.css';

import {StrictMode, useEffect, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Theme} from '@astryxdesign/core/theme';
import {LayerProvider} from '@astryxdesign/core/Layer';
import {themes, defaultThemeSlug} from './astryx-themes';
import {StoreProvider} from './lib/store';
import {checkAI} from './lib/ai';
import App from './App';

type Mode = 'light' | 'dark';
const THEME_KEY = 'fitcore.theme';

function savedMode(): Mode | null {
  try {
    const v = localStorage.getItem(THEME_KEY);
    return v === 'light' || v === 'dark' ? v : null;
  } catch {
    return null;
  }
}

const systemMode = (): Mode => (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');

function Root() {
  // Dark unless the person or their system asks for light, as in the original app.
  const [mode, setMode] = useState<Mode>(() => savedMode() || systemMode());
  useEffect(() => {
    const mq = matchMedia('(prefers-color-scheme: light)');
    const on = () => {
      if (!savedMode()) setMode(systemMode());
    };
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  useEffect(() => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', mode === 'light' ? '#f2f4ee' : '#111311');
  }, [mode]);
  const toggle = () => {
    const next = mode === 'light' ? 'dark' : 'light';
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // Private mode.
    }
    setMode(next);
  };
  return (
    <Theme theme={themes[defaultThemeSlug]} mode={mode}>
      <LayerProvider>
        <StoreProvider>
          <App mode={mode} onToggleMode={toggle} />
        </StoreProvider>
      </LayerProvider>
    </Theme>
  );
}

checkAI();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
