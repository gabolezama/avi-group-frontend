import React, { useState } from 'react';
import {
  Box,
  Flex,
  Heading,
  Text,
  Button,
  HStack,
  Input,
  InputGroup,
  Table,
  Switch,
  IconButton,
} from '@chakra-ui/react';
import {
  FiSearch,
  FiPlus,
  FiEdit2,
  FiTrash2,
  FiChevronLeft,
  FiChevronRight,
} from 'react-icons/fi';

const INITIAL_PRODUCTS = [
  {
    id: '1',
    name: 'Acetaminofén 500mg',
    category: 'Paracetamol · Analgésicos',
    presentation: 'Caja x 10 tabletas',
    price: '2.50',
    available: true,
  },
  {
    id: '2',
    name: 'Loratadina 10mg',
    category: 'Antialérgicos',
    presentation: 'Caja x 10 tabletas',
    price: '3.20',
    available: true,
  },
  {
    id: '3',
    name: 'Amoxicilina 500mg',
    category: 'Antibióticos',
    presentation: 'Caja x 12 cápsulas',
    price: '5.80',
    available: false,
  },
  {
    id: '4',
    name: 'Ibuprofeno 400mg',
    category: 'Antiinflamatorios',
    presentation: 'Caja x 10 tabletas',
    price: '3.50',
    available: true,
  },
  {
    id: '5',
    name: 'Vitamina C 1g',
    category: 'Vitaminas y suplementos',
    presentation: 'Tubo x 10 tabletas',
    price: '4.25',
    available: true,
  },
  {
    id: '6',
    name: 'Omeprazol 20mg',
    category: 'Gastroprotectores',
    presentation: 'Caja x 14 cápsulas',
    price: '6.10',
    available: true,
  },
  {
    id: '7',
    name: 'Solución fisiológica 0.9%',
    category: 'Cuidado e higiene',
    presentation: 'Frasco de 500ml',
    price: '2.90',
    available: false,
  },
];

export const StockView = () => {
  const [products, setProducts] = useState(INITIAL_PRODUCTS);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');

  const handlePriceChange = (id, value) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, price: value } : p))
    );
  };

  const handleToggleAvailable = (id) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, available: !p.available } : p))
    );
  };

  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.category.toLowerCase().includes(search.toLowerCase());
    if (!matchesSearch) return false;
    if (filter === 'available') return p.available;
    if (filter === 'out') return !p.available;
    return true;
  });

  return (
    <Box>
      {/* HEADER DE PÁGINA */}
      <Flex justify="space-between" align="flex-start" mb={6}>
        <Box>
          <Heading size="lg" color="gray.900" mb={1}>
            Mi Stock
          </Heading>
          <Text fontSize="sm" color="gray.500">
            Consulta y actualiza la disponibilidad de tus productos al instante.
          </Text>
        </Box>
        <Button
          bg="#1B75E8"
          color="white"
          _hover={{ bg: '#1560C4' }}
          size="md"
          borderRadius="lg"
          fontWeight="600"
        >
          <FiPlus />
          Agregar producto
        </Button>
      </Flex>

      {/* BUSCADOR + FILTROS */}
      <Flex gap={4} mb={6} wrap="wrap" align="center">
        <InputGroup
          flex="1"
          minW="280px"
          startElement={<FiSearch color="#9CA3AF" />}
        >
          <Input
            bg="white"
            placeholder="Buscar en mi inventario..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            borderColor="gray.200"
            borderRadius="lg"
            fontSize="sm"
          />
        </InputGroup>

        <HStack gap={2}>
          <Button
            size="sm"
            h="40px"
            px={4}
            borderRadius="lg"
            bg={filter === 'all' ? '#EBF4FF' : 'white'}
            color={filter === 'all' ? '#1B75E8' : 'gray.600'}
            border="1px solid"
            borderColor={filter === 'all' ? 'transparent' : 'gray.200'}
            onClick={() => setFilter('all')}
          >
            Todos <Text as="span" ml={1.5} fontWeight="700">1,240</Text>
          </Button>
          <Button
            size="sm"
            h="40px"
            px={4}
            borderRadius="lg"
            bg={filter === 'available' ? '#EBF4FF' : 'white'}
            color={filter === 'available' ? '#1B75E8' : 'gray.600'}
            border="1px solid"
            borderColor={filter === 'available' ? 'transparent' : 'gray.200'}
            onClick={() => setFilter('available')}
          >
            Disponibles <Text as="span" ml={1.5} fontWeight="700">1,198</Text>
          </Button>
          <Button
            size="sm"
            h="40px"
            px={4}
            borderRadius="lg"
            bg={filter === 'out' ? '#EBF4FF' : 'white'}
            color={filter === 'out' ? '#1B75E8' : 'gray.600'}
            border="1px solid"
            borderColor={filter === 'out' ? 'transparent' : 'gray.200'}
            onClick={() => setFilter('out')}
          >
            Agotados <Text as="span" ml={1.5} fontWeight="700">42</Text>
          </Button>
        </HStack>
      </Flex>

      {/* CARD DE TABLA */}
      <Box
        bg="white"
        borderRadius="xl"
        border="1px solid"
        borderColor="gray.200"
        overflow="hidden"
      >
        <Flex
          justify="space-between"
          align="center"
          px={6}
          py={4}
          borderBottom="1px solid"
          borderColor="gray.100"
        >
          <Text fontWeight="700" fontSize="md" color="gray.800">
            Inventario de Farmacia Central
          </Text>
          <Text fontSize="xs" color="gray.400">
            Última actualización: hace 2h
          </Text>
        </Flex>

        <Table.ScrollArea>
          <Table.Root size="md" interactive>
            <Table.Header>
              <Table.Row bg="transparent">
                <Table.ColumnHeader color="gray.400" fontSize="xs" py={3.5}>
                  PRODUCTO
                </Table.ColumnHeader>
                <Table.ColumnHeader color="gray.400" fontSize="xs" py={3.5}>
                  PRESENTACIÓN
                </Table.ColumnHeader>
                <Table.ColumnHeader color="gray.400" fontSize="xs" py={3.5}>
                  PRECIO $
                </Table.ColumnHeader>
                <Table.ColumnHeader color="gray.400" fontSize="xs" py={3.5}>
                  DISPONIBILIDAD
                </Table.ColumnHeader>
                <Table.ColumnHeader color="gray.400" fontSize="xs" py={3.5}>
                  ACCIONES
                </Table.ColumnHeader>
              </Table.Row>
            </Table.Header>

            <Table.Body>
              {filteredProducts.map((product) => (
                <Table.Row key={product.id}>
                  <Table.Cell py={3.5}>
                    <Text fontWeight="600" fontSize="sm" color="gray.800">
                      {product.name}
                    </Text>
                    <Text fontSize="xs" color="gray.500">
                      {product.category}
                    </Text>
                  </Table.Cell>
                  <Table.Cell fontSize="sm" color="gray.600">
                    {product.presentation}
                  </Table.Cell>
                  <Table.Cell>
                    <Input
                      value={product.price}
                      onChange={(e) => handlePriceChange(product.id, e.target.value)}
                      size="sm"
                      w="96px"
                      borderRadius="md"
                      borderColor="gray.200"
                      fontWeight="500"
                    />
                  </Table.Cell>
                  <Table.Cell>
                    <HStack gap={2.5}>
                      <Switch.Root
                        colorPalette="green"
                        checked={product.available}
                        onCheckedChange={() => handleToggleAvailable(product.id)}
                      >
                        <Switch.HiddenInput />
                        <Switch.Control>
                          <Switch.Thumb />
                        </Switch.Control>
                      </Switch.Root>
                      <Text
                        fontSize="xs"
                        fontWeight="600"
                        color={product.available ? 'green.600' : 'red.500'}
                      >
                        {product.available ? 'Disponible' : 'Agotado'}
                      </Text>
                    </HStack>
                  </Table.Cell>
                  <Table.Cell>
                    <HStack gap={1}>
                      <IconButton
                        aria-label="Editar producto"
                        variant="ghost"
                        size="sm"
                        color="gray.500"
                      >
                        <FiEdit2 />
                      </IconButton>
                      <IconButton
                        aria-label="Eliminar producto"
                        variant="ghost"
                        size="sm"
                        color="gray.500"
                      >
                        <FiTrash2 />
                      </IconButton>
                    </HStack>
                  </Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table.Root>
        </Table.ScrollArea>

        {/* PAGINACIÓN */}
        <Flex
          justify="space-between"
          align="center"
          px={6}
          py={4}
          borderTop="1px solid"
          borderColor="gray.100"
        >
          <Text fontSize="xs" color="gray.500">
            Mostrando 1–7 de 1,240 productos
          </Text>

          <HStack gap={1}>
            <IconButton
              aria-label="Anterior"
              size="xs"
              variant="ghost"
              color="gray.500"
            >
              <FiChevronLeft />
            </IconButton>
            <Button size="xs" bg="#EBF4FF" color="#1B75E8" fontWeight="700">
              1
            </Button>
            <Button size="xs" variant="ghost" color="gray.600">
              2
            </Button>
            <Button size="xs" variant="ghost" color="gray.600">
              3
            </Button>
            <Text fontSize="xs" color="gray.400" px={1}>
              ...
            </Text>
            <Button size="xs" variant="ghost" color="gray.600">
              178
            </Button>
            <IconButton
              aria-label="Siguiente"
              size="xs"
              variant="ghost"
              color="gray.500"
            >
              <FiChevronRight />
            </IconButton>
          </HStack>
        </Flex>
      </Box>

      {/* NOTA INFERIOR */}
      <Flex justify="space-between" align="center" mt={4} px={1} pr={16}>
        <Text fontSize="xs" color="gray.500">
          Los cambios de disponibilidad se reflejan inmediatamente en las respuestas de AVI Bot.
        </Text>
        <Text fontSize="xs" fontWeight="600" color="#1B75E8">
          Solo mi inventario
        </Text>
      </Flex>
    </Box>
  );
};