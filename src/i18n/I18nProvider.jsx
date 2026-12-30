import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  SUPPORTED_LOCALES,
  createTranslator,
  getActiveLocale,
  resolveApiError,
  setActiveLocale,
  subscribeLocaleChange,
} from './index';
import { I18nContext } from './i18nContext';

export function I18nProvider({ children, initialLocale }) {
  const [locale, setLocaleState] = useState(() =>
    initialLocale ? setActiveLocale(initialLocale) : getActiveLocale()
  );

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = locale;
      const localizedTitle = createTranslator(locale)('common.appTitle');
      if (localizedTitle && localizedTitle !== 'common.appTitle') {
        document.title = localizedTitle;
      }
    }
  }, [locale]);

  useEffect(() => subscribeLocaleChange(setLocaleState), []);

  const setLocale = useCallback((nextLocale) => {
    setActiveLocale(nextLocale);
  }, []);

  const value = useMemo(() => {
    const tr = createTranslator(locale);
    return {
      locale,
      supportedLocales: SUPPORTED_LOCALES,
      setLocale,
      t: tr,
      resolveError: (error, fallbackKey) => resolveApiError(error, fallbackKey, tr),
    };
  }, [locale, setLocale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}
