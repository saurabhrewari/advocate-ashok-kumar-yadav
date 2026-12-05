import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';

// Capture browser PWA install prompt globally so Chamber App can trigger 1-tap install anytime
if (typeof window !== 'undefined') {
  window.__akyInstallPrompt = null;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    window.__akyInstallPrompt = e;
    window.dispatchEvent(new CustomEvent('aky-install-available'));
  });
  window.addEventListener('appinstalled', () => {
    window.__akyInstallPrompt = null;
    window.dispatchEvent(new CustomEvent('aky-app-installed'));
  });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    });
  }
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
