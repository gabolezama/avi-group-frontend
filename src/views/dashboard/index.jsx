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
import { farmaciaApi } from '../../services/api';

const NAV_ITEMS = [
  { label: 'Mi Panel Principal', path: '/main', icon: FiGrid },
  { label: 'Cargar Inventario', path: '/load-stock', icon: FiUpload },
  { label: 'Mi Stock', path: '/stock', icon: FiBox },
  { label: 'Mensajes y Bot AVI', path: '/messages', icon: FiMessageSquare },
  { label: 'Perfil y Horarios', path: '/profile', icon: FiClock },
];

const ROLE_LABELS = {
  PHARMACY_ADMIN: 'Administrador de farmacia',
  ADMIN: 'Administrador',
  DOCTOR: 'Médico',
  PATIENT: 'Paciente',
};

export const DashboardLayout = () => {
  const navigate = useNavigate();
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

  const establishmentName = farmacia?.nombre || user?.nombre || 'Mi establecimiento';
  const roleLabel = ROLE_LABELS[user?.role] || user?.role || 'Usuario';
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
      setToggleError(err?.message || 'No se pudo actualizar el estado de la sucursal.');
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
              AVI
            </Text>
          </HStack>

          {/* Info Establecimiento */}
          <Box px={2} mb={6}>
            <Text fontWeight="700" fontSize="sm" color="gray.800" lineClamp={1}>
              {establishmentName}
            </Text>
            <Text fontSize="xs" color="gray.500">
              {activeSucursal?.nombre_sucursal || 'Portal del establecimiento'}
            </Text>

            {sucursales.length > 1 && (
              <Box mt={2.5}>
                <Box
                  as="select"
                  aria-label="Seleccionar sucursal"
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
          <VStack as="nav" aria-label="Navegación principal" gap={1} align="stretch">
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
                      <Text fontSize="sm">{item.label}</Text>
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
              Tu espacio privado
            </Text>
            <Text fontSize="xs" color="gray.500" lineHeight="short">
              Solo tus productos, tus pacientes y tu equipo.
            </Text>
          </Box>
          <Separator mb={3} />
          <Text fontSize="xs" fontWeight="600" color="gray.700" px={1} lineClamp={1}>
            {user?.email || establishmentName}
          </Text>
          <Text fontSize="xs" color="gray.400" px={1} mb={3}>
            {roleLabel}
          </Text>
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
            Cerrar sesión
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
                Mi Local: {isStoreOpen ? 'Abierto' : 'Cerrado'}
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
