import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';

// StrictMode note: in development React double-invokes renders to detect
// impure components, so every render badge shows 2x. Production builds
// (npm run build && npm run preview) show true counts. Keeping StrictMode ON
// is itself a lesson: your components must survive double-rendering.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
