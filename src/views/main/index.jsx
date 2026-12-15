import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Flex,
  Grid,
  Heading,
  Text,
  Button,
  HStack,
  Table,
  Badge,
} from '@chakra-ui/react';
import {
  FiArrowUpRight,
  FiPlus,
  FiUpload,
  FiArrowRight,
} from 'react-icons/fi';
import { HiSparkles } from 'react-icons/hi2';

const RECENT_CHANGES = [
  {
    id: '1',
    product: 'Acetaminofén 500mg',
    update: 'Precio actualizado',
    updateColor: 'gray.500',
    date: 'Hace 2h',
  },
  {
    id: '2',
    product: 'Loratadina 10mg',
    update: 'Disponible',
    updateColor: 'gray.500',
    date: 'Hace 2h',
  },
  {
    id: '3',
    product: 'Amoxicilina 500mg',
    update: 'Agotado',
    updateColor: 'red.500',
    date: 'Hace 3h',
  },
  {
    id: '4',
    product: 'Ibuprofeno 400mg',
    update: 'Producto agregado',
    updateColor: 'gray.500',
    date: 'Hace 4h',
  },
];

export const MainView = () => {
  const navigate = useNavigate();

  return (
    <Box>
      {/* HEADER */}
      <Flex
        justify="space-between"
        align="flex-start"
        wrap="wrap"
        gap={4}
        mb={6}
      >
        <Box>
          <Heading size="lg" color="gray.900" mb={1}>
            Mi Panel Principal
          </Heading>
          <Text fontSize="sm" color="gray.500">
            Todo lo que necesitas para operar Farmacia Central, en un solo lugar.
          </Text>
        </Box>

        <HStack gap={3}>
          <HStack
            bg="#EBF4FF"
            color="#1B75E8"
            px={3}
            py={1.5}
            borderRadius="full"
            fontSize="xs"
            fontWeight="600"
            gap={1.5}
          >
            <Box w="6px" h="6px" borderRadius="full" bg="#1B75E8" />
            <Text>Mi espacio privado</Text>
          </HStack>

          <Button
            bg="#1B75E8"
            color="white"
            _hover={{ bg: '#1560C4' }}
            size="sm"
            h="36px"
            px={4}
            borderRadius="lg"
            fontWeight="600"
          >
            Ver analítica <FiArrowRight />
          </Button>
        </HStack>
      </Flex>

      {/* 3 KPI CARDS */}
      <Grid
        templateColumns={{ base: '1fr', md: 'repeat(3, 1fr)' }}
        gap={5}
        mb={5}
      >
        {/* KPI 1 */}
        <Box
          bg="white"
          p={5}
          borderRadius="xl"
          border="1px solid"
          borderColor="gray.200"
          cursor="pointer"
          _hover={{ borderColor: 'blue.300' }}
          onClick={() => navigate('/stock')}
        >
          <Text fontSize="xs" fontWeight="500" color="gray.500" mb={2}>
            Mis Productos Activos
          </Text>
          <Flex justify="space-between" align="center" mb={3}>
            <Heading size="xl" color="gray.900" fontWeight="700">
              1,240
            </Heading>
            <FiArrowUpRight color="#1B75E8" size={18} />
          </Flex>
          <Text fontSize="xs" fontWeight="600" color="#1B75E8">
            +24 productos esta semana
          </Text>
        </Box>

        {/* KPI 2 */}
        <Box
          bg="white"
          p={5}
          borderRadius="xl"
          border="1px solid"
          borderColor="gray.200"
          cursor="pointer"
          _hover={{ borderColor: 'green.300' }}
          onClick={() => navigate('/stock')}
        >
          <Text fontSize="xs" fontWeight="500" color="gray.500" mb={2}>
            Última Actualización de Mi Stock
          </Text>
          <Flex justify="space-between" align="center" mb={3}>
            <Heading size="xl" color="gray.900" fontWeight="700">
              Hace 2h
            </Heading>
            <FiArrowUpRight color="#2DB83D" size={18} />
          </Flex>
          <Text fontSize="xs" fontWeight="600" color="#2DB83D">
            Inventario sincronizado
          </Text>
        </Box>

        {/* KPI 3 */}
        <Box
          bg="white"
          p={5}
          borderRadius="xl"
          border="1px solid"
          borderColor="gray.200"
          cursor="pointer"
          _hover={{ borderColor: 'blue.300' }}
          onClick={() => navigate('/messages')}
        >
          <Text fontSize="xs" fontWeight="500" color="gray.500" mb={2}>
            Consultas de Pacientes Hoy
          </Text>
          <Flex justify="space-between" align="center" mb={3}>
            <Heading size="xl" color="gray.900" fontWeight="700">
              18
            </Heading>
            <FiArrowUpRight color="#1B75E8" size={18} />
          </Flex>
          <Text fontSize="xs" fontWeight="600" color="#1B75E8">
            14 resueltas por AVI Bot
          </Text>
        </Box>
      </Grid>

      {/* ACCIONES RÁPIDAS */}
      <Grid
        templateColumns={{ base: '1fr', md: 'repeat(2, 1fr)' }}
        gap={5}
        mb={6}
      >
        <Flex
          bg="#F3F8FF"
          border="1px solid"
          borderColor="#DCEBFE"
          borderRadius="xl"
          p={4}
          align="center"
          justify="space-between"
          cursor="pointer"
          _hover={{ bg: '#EAF2FF' }}
          onClick={() => navigate('/load-stock')}
        >
          <HStack gap={4}>
            <Flex
              w="42px"
              h="42px"
              borderRadius="lg"
              bg="white"
              color="#1B75E8"
              align="center"
              justify="center"
              border="1px solid"
              borderColor="#DCEBFE"
              flexShrink={0}
            >
              <FiPlus size={18} />
            </Flex>
            <Box>
              <Text fontWeight="700" fontSize="sm" color="#1B75E8">
                + Agregar Producto Uno a Uno
              </Text>
              <Text fontSize="xs" color="gray.500">
                Registra un producto en pocos pasos.
              </Text>
            </Box>
          </HStack>
          <FiArrowRight color="#1B75E8" size={18} />
        </Flex>

        <Flex
          bg="#F3F8FF"
          border="1px solid"
          borderColor="#DCEBFE"
          borderRadius="xl"
          p={4}
          align="center"
          justify="space-between"
          cursor="pointer"
          _hover={{ bg: '#EAF2FF' }}
          onClick={() => navigate('/load-stock')}
        >
          <HStack gap={4}>
            <Flex
              w="42px"
              h="42px"
              borderRadius="lg"
              bg="white"
              color="#1B75E8"
              align="center"
              justify="center"
              border="1px solid"
              borderColor="#DCEBFE"
              flexShrink={0}
            >
              <FiUpload size={18} />
            </Flex>
            <Box>
              <Text fontWeight="700" fontSize="sm" color="#1B75E8">
                Subir Mi Excel .xlsx/.csv
              </Text>
              <Text fontSize="xs" color="gray.500">
                Actualiza todo tu inventario de una vez.
              </Text>
            </Box>
          </HStack>
          <FiArrowRight color="#1B75E8" size={18} />
        </Flex>
      </Grid>

      {/* ACTIVIDAD RECIENTE + CARD AVI BOT */}
      <Grid
        templateColumns={{ base: '1fr', lg: '1.75fr 1fr' }}
        gap={5}
        alignItems="start"
      >
        {/* ÚLTIMOS CAMBIOS */}
        <Box
          bg="white"
          borderRadius="xl"
          border="1px solid"
          borderColor="gray.200"
          overflow="hidden"
        >
          <Flex
            justify="space-between"
            align="flex-start"
            px={6}
            py={4}
            borderBottom="1px solid"
            borderColor="gray.100"
          >
            <Box>
              <Text fontWeight="700" fontSize="md" color="gray.800">
                Últimos cambios en mi inventario
              </Text>
              <Text fontSize="xs" color="gray.500">
                Actividad reciente de Farmacia Central
              </Text>
            </Box>

            <Button
              variant="ghost"
              size="xs"
              color="#1B75E8"
              fontWeight="600"
              onClick={() => navigate('/stock')}
            >
              Ver mi stock <FiArrowRight />
            </Button>
          </Flex>

          <Table.ScrollArea>
            <Table.Root size="sm">
              <Table.Header>
                <Table.Row bg="#F8FAFC">
                  <Table.ColumnHeader color="gray.400" fontSize="xs" py={3}>
                    PRODUCTO
                  </Table.ColumnHeader>
                  <Table.ColumnHeader color="gray.400" fontSize="xs" py={3}>
                    ACTUALIZACIÓN
                  </Table.ColumnHeader>
                  <Table.ColumnHeader color="gray.400" fontSize="xs" py={3}>
                    FECHA
                  </Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {RECENT_CHANGES.map((item) => (
                  <Table.Row key={item.id}>
                    <Table.Cell py={3.5} fontWeight="600" fontSize="sm" color="gray.800">
                      {item.product}
                    </Table.Cell>
                    <Table.Cell py={3.5} fontSize="xs" fontWeight="500" color={item.updateColor}>
                      {item.update}
                    </Table.Cell>
                    <Table.Cell py={3.5} fontSize="xs" color="gray.500">
                      {item.date}
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Root>
          </Table.ScrollArea>

          <Box px={6} py={3} borderTop="1px solid" borderColor="gray.100">
            <Text fontSize="xs" color="gray.400">
              Solo se muestra la actividad de tu establecimiento.
            </Text>
          </Box>
        </Box>

        {/* CARD AVI BOT */}
        <Box
          bg="#EFF6FF"
          border="1px solid"
          borderColor="#DBEAFE"
          borderRadius="xl"
          p={6}
        >
          <Flex justify="space-between" align="center" mb={4}>
            <HStack gap={1.5} color="#1B75E8" fontWeight="700" fontSize="sm">
              <HiSparkles size={16} />
              <Text>AVI Bot</Text>
            </HStack>
            <Badge
              bg="#DCFCE7"
              color="#15803D"
              borderRadius="full"
              px={2.5}
              py={0.5}
              fontSize="xs"
              fontWeight="600"
              textTransform="none"
            >
              Activo
            </Badge>
          </Flex>

          <Text fontWeight="700" fontSize="md" color="gray.900" mb={4}>
            Más tiempo para tus usuarios.
          </Text>

          <HStack align="baseline" gap={3} mb={3}>
            <Text fontSize="3xl" fontWeight="800" color="#1B75E8" lineHeight="1">
              78%
            </Text>
            <Text fontSize="xs" color="gray.500" lineHeight="short">
              <Text as="span" fontWeight="700" color="gray.700">
                14 de 18 consultas
              </Text>{' '}
              resueltas automáticamente
            </Text>
          </HStack>

          {/* Barra de progreso */}
          <Box w="100%" h="6px" bg="#DBEAFE" borderRadius="full" overflow="hidden" mb={4}>
            <Box w="78%" h="100%" bg="#1B75E8" borderRadius="full" />
          </Box>

          <Text fontSize="xs" color="gray.500" lineHeight="relaxed" mb={4}>
            AVI responde usando únicamente la disponibilidad de tu stock.
          </Text>

          <Button
            variant="plain"
            p={0}
            h="auto"
            fontSize="xs"
            fontWeight="700"
            color="#1B75E8"
            onClick={() => navigate('/messages')}
          >
            Mensajes <FiArrowRight />
          </Button>
        </Box>
      </Grid>
    </Box>
  );
};

export default MainView;