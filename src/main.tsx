import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

async function unregisterStaleVitePwaDevWorkers(): Promise<void> {
  if (!import.meta.env.DEV || !('serviceWorker' in navigator)) return;

  const registrations = await navigator.serviceWorker.getRegistrations();
  const staleRegistrations = registrations.filter((registration) =>
    [registration.active, registration.waiting, registration.installing].some((worker) => {
      if (!worker) return false;
      const scriptUrl = new URL(worker.scriptURL);
      return scriptUrl.pathname.endsWith('/dev-sw.js') && scriptUrl.searchParams.has('dev-sw');
    })
  );
  if (staleRegistrations.length === 0) return;

  const unregistered = await Promise.all(staleRegistrations.map((registration) => registration.unregister()));
  if (unregistered.some(Boolean) && navigator.serviceWorker.controller) {
    window.location.reload();
  }
}

void unregisterStaleVitePwaDevWorkers().catch((error: unknown) => {
  console.error('Failed to remove stale Vite PWA development service workers:', error);
});

createRoot(document.getElementById('root')!).render(<App />);
