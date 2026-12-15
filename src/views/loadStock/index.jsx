import React, { useState, useRef } from 'react';
import {
  Box,
  Flex,
  VStack,
  HStack,
  Heading,
  Text,
  Button,
  Input,
  Table,
  Switch,
  Badge,
  IconButton,
} from '@chakra-ui/react';
import {
  FiUploadCloud,
  FiDownload,
  FiPlus,
  FiTrash2,
  FiCheckCircle,
} from 'react-icons/fi';

export default function LoadStockView() {
  // --- Estados para Carga Masiva (Card 1) ---
  const [bulkProducts, setBulkProducts] = useState([]);
  const [isDragging, setIsDragging] = useState(false);
  const [fileName, setFileName] = useState('');
  const [isSavingBulk, setIsSavingBulk] = useState(false);
  const fileInputRef = useRef(null);

  // --- Estados para Carga Individual (Card 2) ---
  const [singleProduct, setSingleProduct] = useState({
    nombre: '',
    presentacion: '',
    precio: '',
    disponible: true,
  });

  // 1. Descargar plantilla CSV AVI
  const handleDownloadTemplate = () => {
    const csvContent =
      'nombre,presentacion,precio,disponible\n' +
      'Harina de Maíz Precocida,1 kg,1.25,true\n' +
      'Aceite Vegetal,1 L,2.80,true\n' +
      'Arroz Blanco Tipo I,900 g,1.10,false\n';

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'plantilla_carga_masiva_AVI.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // 2. Parsear archivo CSV (y base para Excel)
  const parseCSV = (text) => {
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length < 2) return [];

    // Detectar separador (coma o punto y coma)
    const separator = lines[0].includes(';') ? ';' : ',';
    const headers = lines[0].split(separator).map((h) => h.trim().toLowerCase());

    return lines.slice(1).map((line, index) => {
      const cols = line.split(separator).map((c) => c.trim());
      const row = {};
      headers.forEach((header, i) => {
        row[header] = cols[i] ?? '';
      });

      const dispRaw = String(row.disponible || '').toLowerCase();
      const disponible =
        dispRaw === 'true' || dispRaw === '1' || dispRaw === 'si' || dispRaw === 'sí';

      return {
        id: `${Date.now()}-${index}`,
        nombre: row.nombre || 'Sin nombre',
        presentacion: row.presentacion || '-',
        precio: parseFloat(row.precio) || 0,
        disponible,
      };
    });
  };

  const processFile = (file) => {
    if (!file) return;
    setFileName(file.name);

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result;
      if (typeof content === 'string') {
        const parsed = parseCSV(content);
        setBulkProducts(parsed);
      }
      // Si instalas 'xlsx', aquí puedes leer también .xlsx/.xls usando XLSX.read(content, { type: 'array' })
    };
    reader.readAsText(file);
  };

  // Eventos Drag & Drop
  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    processFile(file);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    processFile(file);
  };

  const handleRemoveBulkRow = (id) => {
    setBulkProducts((prev) => prev.filter((item) => item.id !== id));
  };

  // 3. Guardar carga masiva en sistema
  const handleSaveBulkProducts = async () => {
    if (bulkProducts.length === 0) return;
    setIsSavingBulk(true);
    try {
      // TODO: Reemplazar con tu llamada real a la API / backend
      console.log('Guardando productos masivos en sistema:', bulkProducts);
      await new Promise((res) => setTimeout(res, 600));
      alert(`Se guardaron ${bulkProducts.length} productos en el sistema.`);
      setBulkProducts([]);
      setFileName('');
    } finally {
      setIsSavingBulk(false);
    }
  };

  // 4. Agregar producto individual
  const handleAddSingleProduct = (e) => {
    e.preventDefault();
    if (!singleProduct.nombre.trim() || !singleProduct.precio) return;

    const newProduct = {
      id: `${Date.now()}`,
      nombre: singleProduct.nombre.trim(),
      presentacion: singleProduct.presentacion.trim() || '-',
      precio: parseFloat(singleProduct.precio) || 0,
      disponible: singleProduct.disponible,
    };

    // Puedes guardarlo directo en API o añadirlo a la tabla de previsualización:
    setBulkProducts((prev) => [...prev, newProduct]);

    // Limpiar formulario
    setSingleProduct({
      nombre: '',
      presentacion: '',
      precio: '',
      disponible: true,
    });
  };

  return (
    <VStack align="stretch" gap={6}>
      {/* Encabezados de la vista */}
      <Box>
        <Heading size="lg" color="gray.800" mb={1}>
          Cargar Inventario
        </Heading>
        <Text color="gray.600" fontSize="sm">
          Importa productos de forma masiva mediante archivo Excel/CSV o agrégalos individualmente.
        </Text>
      </Box>

      {/* CARD 1 (Más grande): Carga Masiva + Tabla + Botón Guardar */}
      <Box
        bg="white"
        p={6}
        borderRadius="xl"
        border="1px solid"
        borderColor="gray.200"
        shadow="sm"
      >
        <VStack align="stretch" gap={6}>

          {/* Contenedor Row: Recuadro Discontinuo (Drag & Drop) + Botón Descargar Plantilla */}
          <Flex
            direction={{ base: 'column', lg: 'row' }}
            gap={4}
            align={{ base: 'stretch', lg: 'center' }}
          >
            {/* Zona Drag & Drop */}
            <Flex
              flex="1"
              direction="column"
              align="center"
              justify="center"
              p={8}
              border="2px dashed"
              borderColor={isDragging ? 'teal.500' : 'gray.300'}
              bg={isDragging ? 'teal.50' : 'gray.50'}
              borderRadius="lg"
              cursor="pointer"
              transition="all 0.2s"
              _hover={{ borderColor: 'teal.400', bg: 'teal.50/40' }}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
            >
              <Input
                ref={fileInputRef}
                type="file"
                accept=".csv,.xlsx,.xls"
                display="none"
                onChange={handleFileChange}
              />
              <Box as={FiUploadCloud} boxSize="32px" color="teal.500" mb={2} />
              <Text fontWeight="medium" color="gray.700" textAlign="center">
                {fileName
                  ? `Archivo cargado: ${fileName}`
                  : 'Arrastra y suelta aquí tu Excel o CSV de productos'}
              </Text>
              <Text fontSize="xs" color="gray.500" mt={1}>
                o haz clic para explorar en tu equipo (.csv, .xlsx)
              </Text>
            </Flex>

            {/* Botón Descargar Plantilla CSV AVI */}
            <Flex justify={{ base: 'flex-start', lg: 'flex-end' }}>
              <Button
                variant="outline"
                colorPalette="teal"
                size="md"
                onClick={handleDownloadTemplate}
              >
                <FiDownload />
                Descargar plantilla CSV AVI
              </Button>
            </Flex>
          </Flex>

          {/* Tabla de productos cargados */}
          <Box
            border="1px solid"
            borderColor="gray.200"
            borderRadius="lg"
            overflowX="auto"
          >
            <Table.Root size="sm" variant="line">
              <Table.Header bg="gray.50">
                <Table.Row>
                  <Table.ColumnHeader>Nombre</Table.ColumnHeader>
                  <Table.ColumnHeader>Presentación</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="end">Precio</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="center">Disponible</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="center" w="60px">
                    Acción
                  </Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {bulkProducts.length === 0 ? (
                  <Table.Row>
                    <Table.Cell colSpan={5} textAlign="center" py={8} color="gray.400">
                      Aún no hay productos cargados. Sube un archivo o agrega uno abajo.
                    </Table.Cell>
                  </Table.Row>
                ) : (
                  bulkProducts.map((prod) => (
                    <Table.Row key={prod.id}>
                      <Table.Cell fontWeight="medium">{prod.nombre}</Table.Cell>
                      <Table.Cell>{prod.presentacion}</Table.Cell>
                      <Table.Cell textAlign="end">
                        ${Number(prod.precio).toFixed(2)}
                      </Table.Cell>
                      <Table.Cell textAlign="center">
                        <Badge
                          colorPalette={prod.disponible ? 'green' : 'red'}
                          variant="subtle"
                        >
                          {prod.disponible ? 'Sí' : 'No'}
                        </Badge>
                      </Table.Cell>
                      <Table.Cell textAlign="center">
                        <IconButton
                          aria-label="Eliminar fila"
                          size="xs"
                          variant="ghost"
                          colorPalette="red"
                          onClick={() => handleRemoveBulkRow(prod.id)}
                        >
                          <FiTrash2 />
                        </IconButton>
                      </Table.Cell>
                    </Table.Row>
                  ))
                )}
              </Table.Body>
            </Table.Root>
          </Box>

          {/* Esquina inferior derecha: Botón Guardar en sistema */}
          <Flex justify="flex-end">
            <Button
              colorPalette="teal"
              size="md"
              disabled={bulkProducts.length === 0}
              loading={isSavingBulk}
              onClick={handleSaveBulkProducts}
            >
              <FiCheckCircle />
              Guardar productos en sistema ({bulkProducts.length})
            </Button>
          </Flex>
        </VStack>
      </Box>

      {/* CARD 2 (Más pequeña): Agregar producto uno por uno */}
      <Box
        bg="white"
        p={5}
        borderRadius="xl"
        border="1px solid"
        borderColor="gray.200"
        shadow="sm"
      >
        <VStack align="stretch" gap={4}>
          <Heading size="sm" color="gray.800">
            Agregar Producto Individual
          </Heading>

          <form onSubmit={handleAddSingleProduct}>
            <Flex
              direction={{ base: 'column', md: 'row' }}
              gap={3}
              align={{ base: 'stretch', md: 'flex-end' }}
            >
              {/* Nombre */}
              <Box flex="2">
                <Text fontSize="xs" fontWeight="medium" color="gray.600" mb={1}>
                  Nombre
                </Text>
                <Input
                  size="sm"
                  placeholder="Ej. Harina de Maíz"
                  value={singleProduct.nombre}
                  onChange={(e) =>
                    setSingleProduct({ ...singleProduct, nombre: e.target.value })
                  }
                  required
                />
              </Box>

              {/* Presentación */}
              <Box flex="1.5">
                <Text fontSize="xs" fontWeight="medium" color="gray.600" mb={1}>
                  Presentación
                </Text>
                <Input
                  size="sm"
                  placeholder="Ej. 1 kg / Caja x12"
                  value={singleProduct.presentacion}
                  onChange={(e) =>
                    setSingleProduct({ ...singleProduct, presentacion: e.target.value })
                  }
                />
              </Box>

              {/* Precio */}
              <Box flex="1">
                <Text fontSize="xs" fontWeight="medium" color="gray.600" mb={1}>
                  Precio
                </Text>
                <Input
                  size="sm"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  value={singleProduct.precio}
                  onChange={(e) =>
                    setSingleProduct({ ...singleProduct, precio: e.target.value })
                  }
                  required
                />
              </Box>

              {/* Disponible (Switch) */}
              <HStack pb={1} px={2} justify="space-between">
                <Text fontSize="xs" fontWeight="medium" color="gray.600">
                  Disponible
                </Text>
                <Switch.Root
                  colorPalette="teal"
                  checked={singleProduct.disponible}
                  onCheckedChange={(e) =>
                    setSingleProduct({ ...singleProduct, disponible: e.checked })
                  }
                >
                  <Switch.HiddenInput />
                  <Switch.Control>
                    <Switch.Thumb />
                  </Switch.Control>
                </Switch.Root>
              </HStack>

              {/* Botón + Agregar */}
              <Button type="submit" size="sm" colorPalette="teal" px={5}>
                <FiPlus />
                Agregar
              </Button>
            </Flex>
          </form>
        </VStack>
      </Box>
    </VStack>
  );
}