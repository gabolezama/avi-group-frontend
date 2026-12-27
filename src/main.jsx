import { StrictMode } from 'react';
import ReactDOM from 'react-dom/client';
import { ChakraProvider } from '@chakra-ui/react';
import { aviSystem } from './theme';
import { I18nProvider } from './i18n/I18nProvider';
import { ErrorBoundary } from './components/ErrorBoundary';
import App from './App';

ReactDOM.createRoot(document.getElementById('root')).render(
  <StrictMode>
    <I18nProvider>
      <ChakraProvider value={aviSystem}>
        <ErrorBoundary>
          <App />
        </ErrorBoundary>
      </ChakraProvider>
    </I18nProvider>
  </StrictMode>
);
