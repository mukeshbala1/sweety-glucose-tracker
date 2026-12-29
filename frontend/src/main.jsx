import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { MotionConfig } from 'framer-motion';
import '@fontsource-variable/manrope';
import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import './index.css';
import App from './App';
import {
  ThemeProvider,
  applyThemeToDocument,
  readStoredTheme,
} from './context/ThemeContext';

// Apply saved theme synchronously before first render (CSP-safe — no inline script needed)
applyThemeToDocument(readStoredTheme());

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <App />
      </ThemeProvider>
    </MotionConfig>
  </StrictMode>,
);
