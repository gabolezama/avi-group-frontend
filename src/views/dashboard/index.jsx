import React, { useState } from 'react';
import {
  Box,
  Flex,
  VStack,
  HStack,
  Text,
  Icon,
  Switch,
  IconButton,
  Separator,
} from '@chakra-ui/react';
import {
  FiGrid,
  FiUpload,
  FiBox,
  FiMessageSquare,
  FiClock,
  FiPlus,
} from 'react-icons/fi';
import { RiRobot2Line } from 'react-icons/ri';
import { Outlet, useNavigate } from 'react-router-dom';

const NAV_ITEMS = [
  { label: 'Mi Panel Principal', path: '/main', icon: FiGrid },
  { label: 'Cargar Inventario', path: '/load-stock', icon: FiUpload },
  { label: 'Mi Stock', path: '/stock', icon: FiBox },
  { label: 'Mensajes y Bot AVI', path: '/messages', icon: FiMessageSquare },
  { label: 'Perfil y Horarios', path: '/profile', icon: FiClock },
];

export const DashboardLayout = ({
  children,
  activePath = '/mi-stock',
  breadcrumb = 'Mi establecimiento  /  Farmacia Central',
}) => {
  const navigate = useNavigate();
  const [isStoreOpen, setIsStoreOpen] = useState(true);

  return (
    <Flex minH="100vh" bg="#F8FAFC">
      {/* SIDEBAR */}
      <Flex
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
            <Icon color="#1B75E8" boxSize={7}>
              <FiPlus strokeWidth={3.5} />
            </Icon>
            <Text fontSize="2xl" fontWeight="800" color="gray.900" letterSpacing="tight">
              AVI
            </Text>
          </HStack>

          {/* Info Establecimiento */}
          <Box px={2} mb={6}>
            <Text fontWeight="700" fontSize="sm" color="gray.800">
              Farmacia Central
            </Text>
            <Text fontSize="xs" color="gray.500">
              Portal del establecimiento
            </Text>
          </Box>

          {/* Navegación */}
          <VStack gap={1} align="stretch">
            {NAV_ITEMS.map((item) => {
              const isActive = activePath === item.path;
              const ItemIcon = item.icon;
              return (
                <HStack
                  key={item.path}
                  px={3}
                  py={2.5}
                  borderRadius="lg"
                  cursor="pointer"
                  bg={isActive ? '#EBF4FF' : 'transparent'}
                  color={isActive ? '#1B75E8' : 'gray.600'}
                  fontWeight={isActive ? '600' : '500'}
                  _hover={{ bg: isActive ? '#EBF4FF' : 'gray.50' }}
                  onClick={() => navigate(item.path)}
                >
                  <Icon boxSize={4}>
                    <ItemIcon />
                  </Icon>
                  <Text fontSize="sm">{item.label}</Text>
                </HStack>
              );
            })}
          </VStack>
        </Box>

        {/* Footer Sidebar */}
        <Box>
          <Box bg="#F8FAFC" p={3.5} borderRadius="xl" mb={4}>
            <Text fontSize="xs" fontWeight="700" color="#1B75E8" mb={1}>
              Tu espacio privado
            </Text>
            <Text fontSize="xs" color="gray.500" lineHeight="short">
              Solo tus productos, tus pacientes y tu equipo.
            </Text>
          </Box>
          <Separator mb={3} />
          <Text fontSize="xs" color="gray.400" px={1}>
            Farmacia Central - Administrador
          </Text>
        </Box>
      </Flex>

      {/* CONTENIDO PRINCIPAL */}
      <Flex direction="column" flex="1" overflowX="hidden" position="relative">
        {/* TOPBAR VERDE */}
        <Flex
          h="64px"
          bg="#2DB83D"
          color="white"
          px={8}
          align="center"
          justify="space-between"
        >
          <Text fontSize="sm" fontWeight="500">
            {breadcrumb}
          </Text>

          <HStack gap={6}>
            <HStack gap={2.5}>
              <Text fontSize="sm" fontWeight="600">
                Mi Local: {isStoreOpen ? 'Abierto' : 'Cerrado'}
              </Text>
              <Switch.Root
                checked={isStoreOpen}
                onCheckedChange={(e) => setIsStoreOpen(e.checked)}
              >
                <Switch.HiddenInput />
                <Switch.Control bg={isStoreOpen ? 'white' : 'whiteAlpha.500'}>
                  <Switch.Thumb bg="#2DB83D" />
                </Switch.Control>
              </Switch.Root>
            </HStack>
            <Text fontSize="xs" opacity={0.9}>
              Sesión segura
            </Text>
          </HStack>
        </Flex>

        {/* ÁREA DE LA VISTA */}
        <Box flex="1" p={8} maxW="1400px" w="100%" mx="auto">
          <Outlet />
        </Box>

        {/* FAB BOT AVI */}
        <IconButton
          aria-label="Abrir Bot AVI"
          bg="#1B75E8"
          color="white"
          _hover={{ bg: '#1560C4' }}
          borderRadius="full"
          boxSize="52px"
          shadow="lg"
          position="fixed"
          bottom={6}
          right={6}
        >
          <RiRobot2Line size={24} />
        </IconButton>
      </Flex>
    </Flex>
  );
};