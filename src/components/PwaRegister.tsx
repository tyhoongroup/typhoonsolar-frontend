'use client';

import { useEffect } from 'react';
import { PwaInstallModal } from './PwaInstallModal';

export function PwaRegister() {
  useEffect(() => {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      const registerSw = () => {
        navigator.serviceWorker
          .register('/sw.js', { scope: '/' })
          .catch((err) => console.log('PWA ServiceWorker registration:', err));
      };

      if (document.readyState === 'complete') {
        registerSw();
      } else {
        window.addEventListener('load', registerSw, { once: true });
      }
    }
  }, []);

  return <PwaInstallModal />;
}

