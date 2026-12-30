import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AuthContext } from './authContext';
import {
  authApi,
  clearAccessToken,
  farmaciaApi,
  setAccessToken,
  setAuthCallbacks,
} from '../services/api';

export function AuthProvider({
  children,
  initialUser = null,
  initialFarmacia = null,
  initialSucursales = [],
  skipBootstrap = false,
}) {
  const [user, setUser] = useState(initialUser);
  const [farmacia, setFarmacia] = useState(initialFarmacia);
  const [sucursales, setSucursales] = useState(initialSucursales);
  const [selectedSucursalId, setSelectedSucursalId] = useState(
    initialSucursales[0]?.id_sucursal ?? null
  );
  const [isLoading, setIsLoading] = useState(!initialUser && !skipBootstrap);
  const sessionVersionRef = useRef(0);

  const clearSessionState = useCallback(() => {
    sessionVersionRef.current += 1;
    clearAccessToken();
    setUser(null);
    setFarmacia(null);
    setSucursales([]);
    setSelectedSucursalId(null);
  }, []);

  const loadPharmacyProfile = useCallback(async ({ signal } = {}) => {
    const data = await farmaciaApi.getPerfil({ signal });
    const list = Array.isArray(data?.sucursales) ? data.sucursales : [];
    setFarmacia(data?.farmacia ?? null);
    setSucursales(list);
    setSelectedSucursalId((prev) => {
      if (prev && list.some((s) => s.id_sucursal === prev)) return prev;
      return list[0]?.id_sucursal ?? null;
    });
    return data;
  }, []);

  useEffect(() => {
    setAuthCallbacks({
      onExpired: clearSessionState,
      onRefreshed: (payload) => {
        if (payload?.user) {
          setUser(payload.user);
        }
      },
    });
    return () => setAuthCallbacks({});
  }, [clearSessionState]);

  useEffect(() => {
    if (initialUser || skipBootstrap) {
      return undefined;
    }

    let cancelled = false;
    const controller = new AbortController();
    const startVersion = sessionVersionRef.current;

    (async () => {
      try {
        const refreshed = await authApi.refresh();
        if (cancelled || sessionVersionRef.current !== startVersion) return;

        if (!refreshed?.user) {
          clearSessionState();
          return;
        }

        setUser(refreshed.user);
        if (refreshed.user.id_farmacia) {
          try {
            await loadPharmacyProfile({ signal: controller.signal });
          } catch (profileErr) {
            if (
              !cancelled &&
              sessionVersionRef.current === startVersion &&
              profileErr?.name !== 'AbortError'
            ) {
              setFarmacia(null);
              setSucursales([]);
              setSelectedSucursalId(null);
            }
          }
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [initialUser, skipBootstrap, clearSessionState, loadPharmacyProfile]);

  const login = useCallback(
    async (email, password) => {
      sessionVersionRef.current += 1;
      const data = await authApi.login({ email: email.trim(), password });
      setAccessToken(data.accessToken);

      try {
        if (data.user?.id_farmacia) {
          await loadPharmacyProfile();
        } else {
          setFarmacia(null);
          setSucursales([]);
          setSelectedSucursalId(null);
        }
        setUser(data.user);
        setIsLoading(false);
        return data;
      } catch (err) {
        clearSessionState();
        try {
          await authApi.logout();
        } catch (logoutErr) {
          console.warn(
            '[Auth] No se pudo revocar la sesión remota tras error de login:',
            logoutErr?.message || logoutErr
          );
        }
        throw err;
      }
    },
    [loadPharmacyProfile, clearSessionState]
  );

  const logout = useCallback(async () => {
    clearSessionState();
    try {
      await authApi.logout();
    } catch (logoutErr) {
      console.warn(
        '[Auth] No se pudo completar el cierre de sesión remoto:',
        logoutErr?.message || logoutErr
      );
    }
  }, [clearSessionState]);

  const refreshProfile = useCallback(async () => {
    if (!user?.id_farmacia) return null;
    return loadPharmacyProfile();
  }, [user, loadPharmacyProfile]);

  const updateSucursalInState = useCallback((updatedSucursal) => {
    if (!updatedSucursal?.id_sucursal) return;
    setSucursales((prev) =>
      prev.map((s) => (s.id_sucursal === updatedSucursal.id_sucursal ? updatedSucursal : s))
    );
  }, []);

  const activeSucursal = useMemo(() => {
    if (sucursales.length === 0) return null;
    return sucursales.find((s) => s.id_sucursal === selectedSucursalId) || sucursales[0];
  }, [sucursales, selectedSucursalId]);

  const value = useMemo(
    () => ({
      user,
      farmacia,
      sucursales,
      activeSucursal,
      selectedSucursalId: activeSucursal?.id_sucursal ?? null,
      setSelectedSucursalId,
      isAuthenticated: Boolean(user),
      isLoading,
      login,
      logout,
      refreshProfile,
      updateSucursalInState,
    }),
    [
      user,
      farmacia,
      sucursales,
      activeSucursal,
      isLoading,
      login,
      logout,
      refreshProfile,
      updateSucursalInState,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
