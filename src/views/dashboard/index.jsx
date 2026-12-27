import { useState } from 'react';
import {
  Box,
  Button,
  Flex,
  VStack,
  HStack,
  Text,
  Icon,
  Switch,
  Separator,
} from '@chakra-ui/react';
import {
  FiGrid,
  FiUpload,
  FiBox,
  FiMessageSquare,
  FiClock,
  FiPlus,
  FiLogOut,
} from 'react-icons/fi';
import { NavLink, Outlet, useNavigate } from 'react-router';
import { useAuth } from '../../context/authContext';
import { useI18n } from '../../i18n/i18nContext';
import { farmaciaApi } from '../../services/api';

const NAV_ITEMS = [
  { labelKey: 'dashboard.nav.main', path: '/main', icon: FiGrid },
  { labelKey: 'dashboard.nav.loadStock', path: '/load-stock', icon: FiUpload },
  { labelKey: 'dashboard.nav.stock', path: '/stock', icon: FiBox },
  { labelKey: 'dashboard.nav.messages', path: '/messages', icon: FiMessageSquare },
  { labelKey: 'dashboard.nav.profile', path: '/profile', icon: FiClock },
];

const ROLE_LABEL_KEYS = {
  PHARMACY_ADMIN: 'dashboard.roles.PHARMACY_ADMIN',
  ADMIN: 'dashboard.roles.ADMIN',
  DOCTOR: 'dashboard.roles.DOCTOR',
  PATIENT: 'dashboard.roles.PATIENT',
};

export const DashboardLayout = () => {
  const navigate = useNavigate();
  const { t, locale, setLocale, supportedLocales, resolveError } = useI18n();
  const {
    user,
    farmacia,
    sucursales,
    activeSucursal,
    setSelectedSucursalId,
    logout,
    updateSucursalInState,
  } = useAuth();

  const [isTogglingStore, setIsTogglingStore] = useState(false);
  const [toggleError, setToggleError] = useState('');
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const establishmentName = farmacia?.nombre || user?.nombre || t('common.myEstablishment');
  const roleKey = ROLE_LABEL_KEYS[user?.role];
  const roleLabel = roleKey ? t(roleKey) : user?.role || t('dashboard.roles.fallback');
  const isStoreOpen = Boolean(activeSucursal?.activo);

  const breadcrumb = activeSucursal
    ? `${establishmentName}  /  ${activeSucursal.nombre_sucursal}`
    : establishmentName;

  const handleToggleStore = async (checked) => {
    if (!activeSucursal || isTogglingStore) return;
    setToggleError('');
    setIsTogglingStore(true);
    try {
      const res = await farmaciaApi.updateSucursal(activeSucursal.id_sucursal, {
        activo: checked,
      });
      if (res?.sucursal) {
        updateSucursalInState(res.sucursal);
      }
    } catch (err) {
      setToggleError(resolveError(err, 'notifications.dashboard.toggleBranchFailed'));
    } finally {
      setIsTogglingStore(false);
    }
  };

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <Flex minH="100vh" bg="app.canvas">
      {/* SIDEBAR */}
      <Flex
        as="aside"
        direction="column"
        justify="space-between"
        w="250px"
        bg="white"
        borderRight="1px solid"
        borderColor="gray.200"
        px={4}
        py={6}
        flexShrink={0}
      >
        <Box>
          {/* Logo AVI */}
          <HStack gap={2.5} px={2} mb={7}>
            <Icon color="brand.solid" boxSize={7}>
              <FiPlus strokeWidth={3.5} />
            </Icon>
            <Text fontSize="2xl" fontWeight="800" color="gray.900" letterSpacing="tight">
              {t('common.brandName')}
            </Text>
          </HStack>

          {/* Info Establecimiento */}
          <Box px={2} mb={6}>
            <Text fontWeight="700" fontSize="sm" color="gray.800" lineClamp={1}>
              {establishmentName}
            </Text>
            <Text fontSize="xs" color="gray.500">
              {activeSucursal?.nombre_sucursal || t('dashboard.portalSubtitle')}
            </Text>

            {sucursales.length > 1 && (
              <Box mt={2.5}>
                <Box
                  as="select"
                  aria-label={t('dashboard.selectBranchAria')}
                  w="100%"
                  px={2.5}
                  py={1.5}
                  fontSize="xs"
                  bg="app.canvas"
                  border="1px solid"
                  borderColor="gray.200"
                  borderRadius="md"
                  color="gray.700"
                  value={activeSucursal?.id_sucursal ?? ''}
                  onChange={(e) => setSelectedSucursalId(Number(e.target.value))}
                >
                  {sucursales.map((s) => (
                    <option key={s.id_sucursal} value={s.id_sucursal}>
                      {s.nombre_sucursal}
                    </option>
                  ))}
                </Box>
              </Box>
            )}
          </Box>

          {/* Navegación */}
          <VStack as="nav" aria-label={t('dashboard.mainNavAria')} gap={1} align="stretch">
            {NAV_ITEMS.map((item) => {
              const ItemIcon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end
                  style={{ textDecoration: 'none' }}
                >
                  {({ isActive }) => (
                    <HStack
                      px={3}
                      py={2.5}
                      borderRadius="lg"
                      bg={isActive ? 'brand.subtle' : 'transparent'}
                      color={isActive ? 'brand.solid' : 'gray.600'}
                      fontWeight={isActive ? '600' : '500'}
                      _hover={{ bg: isActive ? 'brand.subtle' : 'gray.50' }}
                    >
                      <Icon boxSize={4}>
                        <ItemIcon />
                      </Icon>
                      <Text fontSize="sm">{t(item.labelKey)}</Text>
                    </HStack>
                  )}
                </NavLink>
              );
            })}
          </VStack>
        </Box>

        {/* Footer Sidebar */}
        <Box>
          <Box bg="app.canvas" p={3.5} borderRadius="xl" mb={4}>
            <Text fontSize="xs" fontWeight="700" color="brand.solid" mb={1}>
              {t('dashboard.privateSpaceTitle')}
            </Text>
            <Text fontSize="xs" color="gray.500" lineHeight="short">
              {t('dashboard.privateSpaceDescription')}
            </Text>
          </Box>
          <Separator mb={3} />
          <Text fontSize="xs" fontWeight="600" color="gray.700" px={1} lineClamp={1}>
            {user?.email || establishmentName}
          </Text>
          <Text fontSize="xs" color="gray.400" px={1} mb={3}>
            {roleLabel}
          </Text>
          <Box mb={2.5}>
            <Box
              as="select"
              aria-label={t('common.languageLabel')}
              w="100%"
              px={2.5}
              py={1.5}
              fontSize="xs"
              bg="app.canvas"
              border="1px solid"
              borderColor="gray.200"
              borderRadius="md"
              color="gray.700"
              value={locale}
              onChange={(e) => setLocale(e.target.value)}
            >
              {supportedLocales.map((code) => (
                <option key={code} value={code}>
                  {t(`common.languages.${code}`)}
                </option>
              ))}
            </Box>
          </Box>
          <Button
            size="xs"
            variant="outline"
            borderColor="gray.200"
            color="gray.700"
            w="100%"
            justifyContent="flex-start"
            onClick={handleLogout}
            loading={isLoggingOut}
            disabled={isLoggingOut}
          >
            <FiLogOut />
            {t('dashboard.logout')}
          </Button>
        </Box>
      </Flex>

      {/* CONTENIDO PRINCIPAL */}
      <Flex direction="column" flex="1" overflowX="hidden" position="relative">
        {/* TOPBAR VERDE */}
        <Flex
          as="header"
          h="64px"
          bg="brand.accent"
          color="white"
          px={8}
          align="center"
          justify="space-between"
          gap={4}
        >
          <Text fontSize="sm" fontWeight="500" lineClamp={1}>
            {breadcrumb}
          </Text>

          {activeSucursal && (
            <Switch.Root
              gap={2.5}
              checked={isStoreOpen}
              disabled={isTogglingStore}
              onCheckedChange={(e) => handleToggleStore(e.checked)}
            >
              <Switch.HiddenInput />
              <Switch.Label fontSize="sm" fontWeight="600" color="white">
                {t('dashboard.myStoreStatus', {
                  status: isStoreOpen ? t('dashboard.storeOpen') : t('dashboard.storeClosed'),
                })}
              </Switch.Label>
              <Switch.Control bg="whiteAlpha.500" _checked={{ bg: 'white' }}>
                <Switch.Thumb bg="brand.accent" />
              </Switch.Control>
            </Switch.Root>
          )}
        </Flex>

        {toggleError && (
          <Box
            role="alert"
            bg="status.dangerBg"
            borderBottom="1px solid"
            borderColor="status.dangerBorder"
            px={8}
            py={2}
          >
            <Text fontSize="xs" color="status.dangerFg">
              {toggleError}
            </Text>
          </Box>
        )}

        {/* ÁREA DE LA VISTA */}
        <Box as="main" flex="1" p={8} maxW="1400px" w="100%" mx="auto">
          <Outlet />
        </Box>
      </Flex>
    </Flex>
  );
};
