import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import {
  Badge,
  Box,
  Button,
  Field,
  Flex,
  Heading,
  Icon,
  IconButton,
  Input,
  Table,
  Text,
  VStack,
} from '@chakra-ui/react';
import {
  FiCheckCircle,
  FiDownload,
  FiPlus,
  FiTrash2,
  FiUploadCloud,
} from 'react-icons/fi';
import { useAuth } from '../../context/authContext';
import { useI18n } from '../../i18n/i18nContext';
import { inventarioApi } from '../../services/api';
import {
  buildPharmacyTemplateCsv,
  MAX_CSV_ROWS,
  parseCsvInventory,
  sanitizeCsvCell,
  validateCsvFile,
} from '../../utils/csvParser';
import { validatePriceInput, validateStockInput } from '../../utils/textSearch';

const MAX_INT4 = 2147483647;

export default function LoadStockView() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requestedMode = searchParams.get('mode');
  const { activeSucursal } = useAuth();
  const { t, resolveError } = useI18n();

  // --- Estados de Carga Masiva ---
  const [queueItems, setQueueItems] = useState([]);
  const queueItemsRef = useRef([]);
  const [isDragging, setIsDragging] = useState(false);
  const [fileName, setFileName] = useState('');
  const [parseErrors, setParseErrors] = useState([]);
  const [statusBanner, setStatusBanner] = useState(null); // { type: 'success' | 'error', text }
  const [isSavingBulk, setIsSavingBulk] = useState(false);
  const fileInputRef = useRef(null);
  const bulkSectionRef = useRef(null);
  const singleSectionRef = useRef(null);
  const singleMedInputRef = useRef(null);
  const dragDepthRef = useRef(0);

  useEffect(() => {
    if (requestedMode === 'single') {
      singleSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      singleMedInputRef.current?.focus();
    } else if (requestedMode === 'bulk') {
      bulkSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [requestedMode]);

  // --- Estados de Carga Individual ---
  const [singleProduct, setSingleProduct] = useState({
    id_medicamento: '',
    nombre_comercial: '',
    stock_disponible: '1',
    precio_venta: '',
  });
  const [singleError, setSingleError] = useState('');

  const idSucursal = activeSucursal?.id_sucursal ?? null;
  const isSucursalActive = Boolean(activeSucursal?.activo);

  // 1. Descargar plantilla CSV farmacéutica AVI
  const handleDownloadTemplate = (e) => {
    e.stopPropagation();
    const csvContent = buildPharmacyTemplateCsv();
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', t('loadStock.templateFileName'));
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  // 2. Validar y parsear CSV preservando ítems manuales existentes
  const processFile = (file) => {
    if (!file || isSavingBulk) return;
    setStatusBanner(null);
    setParseErrors([]);

    const fileCheck = validateCsvFile(file);
    if (!fileCheck.ok) {
      setFileName('');
      setParseErrors([fileCheck.error]);
      return;
    }

    setFileName(file.name);
    const reader = new FileReader();
    reader.onerror = () => {
      setParseErrors([t('errors.csv.readFailed')]);
    };
    reader.onload = (event) => {
      const content = event.target?.result;
      if (typeof content !== 'string') {
        setParseErrors([t('errors.csv.invalidTextContent')]);
        return;
      }

      const { items: parsed, errors } = parseCsvInventory(content);
      setParseErrors(errors);

      if (parsed.length === 0) return;

      const merged = new Map();
      for (const existing of queueItemsRef.current) {
        merged.set(existing.id_medicamento, existing);
      }
      for (const item of parsed) {
        merged.set(item.id_medicamento, {
          ...item,
          source: 'csv',
        });
      }
      const combined = Array.from(merged.values());
      const finalItems = combined.length > MAX_CSV_ROWS ? combined.slice(0, MAX_CSV_ROWS) : combined;
      if (combined.length > MAX_CSV_ROWS) {
        setParseErrors([
          ...errors,
          t('errors.csv.queueTruncated', { max: MAX_CSV_ROWS }),
        ]);
      }
      queueItemsRef.current = finalItems;
      setQueueItems(finalItems);
    };
    reader.readAsText(file, 'utf-8');
  };

  // Drag & Drop sin parpadeo
  const handleDragEnter = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (isSavingBulk) return;
    dragDepthRef.current += 1;
    setIsDragging(true);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDragging(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = 0;
    setIsDragging(false);
    if (isSavingBulk) return;
    const file = e.dataTransfer.files?.[0];
    processFile(file);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    // Reset inmediato para permitir volver a elegir el mismo archivo
    e.target.value = '';
    processFile(file);
  };

  const handleRemoveRow = (idMedicamento) => {
    if (isSavingBulk) return;
    const next = queueItemsRef.current.filter((item) => item.id_medicamento !== idMedicamento);
    queueItemsRef.current = next;
    setQueueItems(next);
  };

  // 3. Guardar lote en backend (transaccional)
  const handleSaveBulkProducts = async () => {
    if (queueItems.length === 0 || isSavingBulk || !idSucursal || !isSucursalActive) return;
    setIsSavingBulk(true);
    setStatusBanner(null);

    try {
      const payload = {
        id_sucursal: idSucursal,
        items: queueItems.map((item) => ({
          id_medicamento: item.id_medicamento,
          stock_disponible: item.stock_disponible,
          precio_venta: item.precio_venta,
        })),
      };

      const res = await inventarioApi.uploadBatch(payload);
      const count = res?.procesados ?? queueItems.length;
      queueItemsRef.current = [];
      setQueueItems([]);
      setFileName('');
      setParseErrors([]);
      setStatusBanner({
        type: 'success',
        text: t('notifications.loadStock.batchSuccess', {
          count,
          branch: activeSucursal.nombre_sucursal,
        }),
      });
    } catch (err) {
      setStatusBanner({
        type: 'error',
        text: resolveError(err, 'notifications.loadStock.batchFailed'),
      });
    } finally {
      setIsSavingBulk(false);
    }
  };

  // 4. Agregar producto individual a la cola (preservado junto a ítems CSV)
  const handleAddSingleProduct = (e) => {
    e.preventDefault();
    if (isSavingBulk) return;
    setSingleError('');
    setStatusBanner(null);

    const rawId = singleProduct.id_medicamento.trim();
    const idMedicamento = /^\d+$/.test(rawId) ? Number(rawId) : NaN;
    if (!Number.isSafeInteger(idMedicamento) || idMedicamento <= 0 || idMedicamento > MAX_INT4) {
      setSingleError(t('errors.validation.medIdInvalid'));
      return;
    }

    const stockCheck = validateStockInput(singleProduct.stock_disponible);
    if (!stockCheck.ok) {
      setSingleError(stockCheck.error);
      return;
    }

    const priceCheck = validatePriceInput(singleProduct.precio_venta, {
      allowDecimalComma: true,
    });
    if (!priceCheck.ok) {
      setSingleError(priceCheck.error);
      return;
    }

    const alreadyInQueue = queueItemsRef.current.some(
      (item) => item.id_medicamento === idMedicamento
    );
    if (!alreadyInQueue && queueItemsRef.current.length >= MAX_CSV_ROWS) {
      setSingleError(t('errors.validation.batchLimitReached', { max: MAX_CSV_ROWS }));
      return;
    }

    const safeName =
      sanitizeCsvCell(singleProduct.nombre_comercial) ||
      t('errors.csv.defaultMedName', { id: idMedicamento });

    const withoutDup = queueItemsRef.current.filter(
      (item) => item.id_medicamento !== idMedicamento
    );
    const nextQueue = [
      ...withoutDup,
      {
        id_medicamento: idMedicamento,
        nombre_comercial: safeName,
        stock_disponible: stockCheck.value,
        precio_venta: priceCheck.value,
        source: 'manual',
      },
    ];
    queueItemsRef.current = nextQueue;
    setQueueItems(nextQueue);

    setSingleProduct({
      id_medicamento: '',
      nombre_comercial: '',
      stock_disponible: '1',
      precio_venta: '',
    });
  };

  return (
    <VStack align="stretch" gap={6}>
      {/* Encabezados de la vista */}
      <Box>
        <Heading as="h1" size="lg" color="gray.900" mb={1}>
          {t('loadStock.title')}
        </Heading>
        <Text color="gray.500" fontSize="sm">
          {t('loadStock.subtitle', { max: MAX_CSV_ROWS })}
        </Text>
      </Box>

      {(!idSucursal || !isSucursalActive) && (
        <Box
          role="alert"
          bg="status.warningBg"
          border="1px solid"
          borderColor="status.warningBorder"
          borderRadius="xl"
          p={4}
        >
          <Text fontSize="sm" fontWeight="600" color="status.warningFg">
            {!idSucursal
              ? t('notifications.loadStock.noBranch')
              : t('notifications.loadStock.branchClosed', {
                  branch: activeSucursal.nombre_sucursal,
                })}
          </Text>
        </Box>
      )}

      {statusBanner && (
        <Flex
          role="alert"
          bg={statusBanner.type === 'success' ? 'status.successBg' : 'status.dangerBg'}
          border="1px solid"
          borderColor={statusBanner.type === 'success' ? 'status.successBorder' : 'status.dangerBorder'}
          borderRadius="xl"
          px={5}
          py={3.5}
          align="center"
          justify="space-between"
          gap={4}
          wrap="wrap"
        >
          <Text
            fontSize="sm"
            fontWeight="500"
            color={statusBanner.type === 'success' ? 'status.successFgStrong' : 'status.dangerFg'}
          >
            {statusBanner.text}
          </Text>
          {statusBanner.type === 'success' && (
            <Button
              size="xs"
              bg="brand.solid"
              color="white"
              _hover={{ bg: 'brand.solidHover' }}
              onClick={() => navigate('/stock')}
            >
              {t('loadStock.viewMyStock')}
            </Button>
          )}
        </Flex>
      )}

      {/* CARD 1: Carga Masiva CSV + Tabla + Botón Guardar */}
      <Box
        ref={bulkSectionRef}
        bg="white"
        p={6}
        borderRadius="xl"
        border={requestedMode === 'bulk' ? '2px solid' : '1px solid'}
        borderColor={requestedMode === 'bulk' ? 'brand.solid' : 'gray.200'}
        shadow="sm"
      >
        <VStack align="stretch" gap={5}>
          <Flex
            direction={{ base: 'column', lg: 'row' }}
            gap={4}
            align={{ base: 'stretch', lg: 'center' }}
          >
            {/* Zona Drag & Drop (operable también por teclado) */}
            <Flex
              role="button"
              tabIndex={isSavingBulk ? -1 : 0}
              aria-label={t('loadStock.dropzoneAria')}
              aria-disabled={isSavingBulk}
              flex="1"
              direction="column"
              align="center"
              justify="center"
              p={8}
              border="2px dashed"
              borderColor={isDragging ? 'brand.solid' : 'gray.300'}
              bg={isDragging ? 'brand.infoBg' : 'app.canvas'}
              borderRadius="lg"
              cursor={isSavingBulk ? 'not-allowed' : 'pointer'}
              opacity={isSavingBulk ? 0.6 : 1}
              transition="all 0.2s"
              _hover={isSavingBulk ? undefined : { borderColor: 'brand.solid', bg: 'brand.surface' }}
              _focusVisible={{ outline: '2px solid', outlineColor: 'brand.solid', outlineOffset: '2px' }}
              onDragEnter={handleDragEnter}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => {
                if (!isSavingBulk) fileInputRef.current?.click();
              }}
              onKeyDown={(e) => {
                if (!isSavingBulk && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
            >
              <Input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                display="none"
                disabled={isSavingBulk}
                onClick={(e) => e.stopPropagation()}
                onChange={handleFileChange}
              />
              <Icon boxSize="32px" color="brand.solid" mb={2}>
                <FiUploadCloud />
              </Icon>
              <Text fontWeight="600" color="gray.700" textAlign="center" fontSize="sm">
                {fileName
                  ? t('loadStock.fileLoaded', { fileName })
                  : t('loadStock.dropzonePrompt')}
              </Text>
              <Text fontSize="xs" color="gray.500" mt={1}>
                {t('loadStock.dropzoneHint')}
              </Text>
            </Flex>

            {/* Botón Descargar Plantilla CSV AVI */}
            <Flex justify={{ base: 'flex-start', lg: 'flex-end' }}>
              <Button
                type="button"
                variant="outline"
                borderColor="brand.solid"
                color="brand.solid"
                _hover={{ bg: 'brand.infoBg' }}
                size="md"
                disabled={isSavingBulk}
                onClick={handleDownloadTemplate}
              >
                <FiDownload />
                {t('loadStock.downloadTemplate')}
              </Button>
            </Flex>
          </Flex>

          {parseErrors.length > 0 && (
            <Box
              role="alert"
              bg="status.dangerBg"
              border="1px solid"
              borderColor="status.dangerBorder"
              borderRadius="lg"
              p={4}
            >
              <Text fontSize="xs" fontWeight="700" color="status.dangerFg" mb={1.5}>
                {t('errors.csv.observationsHeading')}
              </Text>
              <VStack align="stretch" gap={1}>
                {parseErrors.slice(0, 10).map((err, idx) => (
                  <Text key={idx} fontSize="xs" color="status.dangerFgStrong">
                    • {err}
                  </Text>
                ))}
                {parseErrors.length > 10 && (
                  <Text fontSize="xs" color="status.dangerFgStrong" fontWeight="600">
                    {t('errors.csv.observationsMore', { count: parseErrors.length - 10 })}
                  </Text>
                )}
              </VStack>
            </Box>
          )}

          {/* Tabla de productos en cola */}
          <Box border="1px solid" borderColor="gray.200" borderRadius="lg" overflowX="auto">
            <Table.Root size="sm" variant="line">
              <Table.Header bg="app.canvas">
                <Table.Row>
                  <Table.ColumnHeader>{t('loadStock.colMedId')}</Table.ColumnHeader>
                  <Table.ColumnHeader>{t('loadStock.colMedication')}</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="end">{t('loadStock.colStock')}</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="end">{t('loadStock.colPrice')}</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="center">{t('loadStock.colStatus')}</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="center" w="60px">
                    {t('loadStock.colAction')}
                  </Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {queueItems.length === 0 ? (
                  <Table.Row>
                    <Table.Cell colSpan={6} textAlign="center" py={8} color="gray.400">
                      {t('loadStock.emptyQueue')}
                    </Table.Cell>
                  </Table.Row>
                ) : (
                  queueItems.map((prod) => (
                    <Table.Row key={prod.id_medicamento}>
                      <Table.Cell fontWeight="600" color="gray.700">
                        #{prod.id_medicamento}
                      </Table.Cell>
                      <Table.Cell fontWeight="500">{prod.nombre_comercial}</Table.Cell>
                      <Table.Cell textAlign="end">{prod.stock_disponible}</Table.Cell>
                      <Table.Cell textAlign="end">
                        ${Number(prod.precio_venta).toFixed(2)}
                      </Table.Cell>
                      <Table.Cell textAlign="center">
                        <Badge
                          colorPalette={prod.stock_disponible > 0 ? 'green' : 'red'}
                          variant="subtle"
                        >
                          {prod.stock_disponible > 0
                            ? t('common.available')
                            : t('common.outOfStock')}
                        </Badge>
                      </Table.Cell>
                      <Table.Cell textAlign="center">
                        <IconButton
                          aria-label={t('loadStock.removeItemAria', { id: prod.id_medicamento })}
                          size="xs"
                          variant="ghost"
                          colorPalette="red"
                          disabled={isSavingBulk}
                          onClick={() => handleRemoveRow(prod.id_medicamento)}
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

          {/* Botón Guardar en sistema */}
          <Flex justify="flex-end">
            <Button
              bg="brand.solid"
              color="white"
              _hover={{ bg: 'brand.solidHover' }}
              size="md"
              disabled={queueItems.length === 0 || isSavingBulk || !idSucursal || !isSucursalActive}
              loading={isSavingBulk}
              onClick={handleSaveBulkProducts}
            >
              <FiCheckCircle />
              {t('loadStock.saveBatchButton', { count: queueItems.length })}
            </Button>
          </Flex>
        </VStack>
      </Box>

      {/* CARD 2: Agregar medicamento individual */}
      <Box
        ref={singleSectionRef}
        bg="white"
        p={5}
        borderRadius="xl"
        border={requestedMode === 'single' ? '2px solid' : '1px solid'}
        borderColor={requestedMode === 'single' ? 'brand.solid' : 'gray.200'}
        shadow="sm"
      >
        <VStack align="stretch" gap={4}>
          <Heading as="h2" size="sm" color="gray.800">
            {t('loadStock.singleTitle')}
          </Heading>

          <Box as="form" onSubmit={handleAddSingleProduct}>
            <Flex
              direction={{ base: 'column', md: 'row' }}
              gap={3}
              align={{ base: 'stretch', md: 'flex-end' }}
            >
              <Field.Root flex="0.9" required>
                <Field.Label fontSize="xs" fontWeight="600" color="gray.600">
                  {t('loadStock.medIdLabel')}
                </Field.Label>
                <Input
                  ref={singleMedInputRef}
                  size="sm"
                  type="number"
                  min={1}
                  step={1}
                  placeholder={t('loadStock.medIdPlaceholder')}
                  disabled={isSavingBulk}
                  value={singleProduct.id_medicamento}
                  onChange={(e) =>
                    setSingleProduct({ ...singleProduct, id_medicamento: e.target.value })
                  }
                />
              </Field.Root>

              <Field.Root flex="2">
                <Field.Label fontSize="xs" fontWeight="600" color="gray.600">
                  {t('loadStock.commercialNameLabel')}
                </Field.Label>
                <Input
                  size="sm"
                  maxLength={150}
                  placeholder={t('loadStock.commercialNamePlaceholder')}
                  disabled={isSavingBulk}
                  value={singleProduct.nombre_comercial}
                  onChange={(e) =>
                    setSingleProduct({ ...singleProduct, nombre_comercial: e.target.value })
                  }
                />
              </Field.Root>

              <Field.Root flex="0.9" required>
                <Field.Label fontSize="xs" fontWeight="600" color="gray.600">
                  {t('loadStock.stockLabel')}
                </Field.Label>
                <Input
                  size="sm"
                  type="number"
                  min={0}
                  step={1}
                  placeholder={t('loadStock.stockPlaceholder')}
                  disabled={isSavingBulk}
                  value={singleProduct.stock_disponible}
                  onChange={(e) =>
                    setSingleProduct({ ...singleProduct, stock_disponible: e.target.value })
                  }
                />
              </Field.Root>

              <Field.Root flex="1" required>
                <Field.Label fontSize="xs" fontWeight="600" color="gray.600">
                  {t('loadStock.priceLabel')}
                </Field.Label>
                <Input
                  size="sm"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder={t('loadStock.pricePlaceholder')}
                  disabled={isSavingBulk}
                  value={singleProduct.precio_venta}
                  onChange={(e) =>
                    setSingleProduct({ ...singleProduct, precio_venta: e.target.value })
                  }
                />
              </Field.Root>

              <Button
                type="submit"
                size="sm"
                bg="brand.solid"
                color="white"
                _hover={{ bg: 'brand.solidHover' }}
                px={5}
                disabled={isSavingBulk}
              >
                <FiPlus />
                {t('loadStock.addToQueueButton')}
              </Button>
            </Flex>

            {singleError && (
              <Text role="alert" fontSize="xs" color="red.600" mt={2.5}>
                {singleError}
              </Text>
            )}
          </Box>
        </VStack>
      </Box>
    </VStack>
  );
}
