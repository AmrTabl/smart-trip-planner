import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { worker } from './mocks/browser';
import './index.css';

// Start the mock server first so fetch calls are intercepted, then render the app
async function start() {
  try {
    await worker.start({ onUnhandledRequest: 'bypass', quiet: true });
  } catch {
    // app still works offline-first without the mock server
  }
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

start();
