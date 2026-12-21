import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import '@fontsource-variable/plus-jakarta-sans';
import App from './app/App.jsx';
import { PwaUpdatePrompt } from './shared/pwa/PwaUpdatePrompt';
// Catches the browser's install offer before React mounts; marks app vs browser.
import './shared/pwa/pwaInstall';
import { AuthProvider } from './modules/auth';
import { ConfirmProvider } from './shared/ui/confirm/ConfirmProvider';
import './index.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Retry only network/server errors; a 4xx will not fix itself on retry.
      retry: (failureCount, error) => (!error.status || error.status >= 500) && failureCount < 2,
      staleTime: 30_000,
    },
  },
});

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <ConfirmProvider>
            <App />
            <PwaUpdatePrompt />
          </ConfirmProvider>
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);
