import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { AuthCoinsProvider } from './contexts/AuthCoinsContext.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <AuthCoinsProvider>
      <App />
    </AuthCoinsProvider>
  </ErrorBoundary>
);
