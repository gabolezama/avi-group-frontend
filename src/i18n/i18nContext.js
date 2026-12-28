import { createContext, useContext } from 'react';
import {
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
  resolveApiError,
  setActiveLocale,
  t,
} from './index';

export const I18nContext = createContext({
  locale: DEFAULT_LOCALE,
  supportedLocales: SUPPORTED_LOCALES,
  setLocale: setActiveLocale,
  t,
  resolveError: (error, fallbackKey) => resolveApiError(error, fallbackKey, t),
});

export function useI18n() {
  return useContext(I18nContext);
}
