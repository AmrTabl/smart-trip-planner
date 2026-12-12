import { setupWorker } from 'msw/browser';
import { handlers } from './handlers';

// Service worker that intercepts fetch calls and answers them with the handlers
export const worker = setupWorker(...handlers);
