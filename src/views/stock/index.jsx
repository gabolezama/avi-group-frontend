import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import {
  Badge,
  Box,
  Button,
  Center,
  Dialog,
  Flex,
  Heading,
  HStack,
  Icon,
  IconButton,
  Input,
  InputGroup,
  Portal,
  Spinner,
  Switch,
  Table,
  Text,
} from '@chakra-ui/react';
import {
  FiCheck,
  FiChevronLeft,
  FiChevronRight,
  FiPlus,
  FiRefreshCw,
  FiSearch,
  FiTrash2,
} from 'react-icons/fi';
import { useAuth } from '../../context/authContext';
import { useI18n } from '../../i18n/i18nContext';
import { inventarioApi } from '../../services/api';
import {
  normalizeSearchText,
  validatePriceInput,
  validateStockInput,
} from '../../utils/textSearch';

const PAGE_SIZE = 15;
const SEARCH_FETCH_LIMIT = 100;
const MAX_SEARCH_PAGES = 10;
const SEARCH_DEBOUNCE_MS = 250;

function formatRelativeTimestamp(isoString, t, locale) {
  if (!isoString) return t('stock.noUpdates');
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return t('stock.noUpdates');
  return date.toLocaleString(locale === 'en' ? 'en-US' : 'es-VE', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
}

function StockBranchPanel({ farmacia, activeSucursal }) {
  const navigate = useNavigate();
  const { t, locale, resolveError } = useI18n();

  const [pagedItems, setPagedItems] = useState([]);
  const [searchCatalog, setSearchCatalog] = useState({ rows: [], truncated: false });
  const [resumen, setResumen] = useState({
    total: 0,
    disponibles: 0,
    agotados: 0,
    ultima_actualizacion: null,
  });
  const [serverPagination, setServerPagination] = useState({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    total_pages: 0,
  });
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    const trimmed = search.trim();
    if (!trimmed) return undefined;
    const timer = setTimeout(() => {
      setDebouncedSearch(trimmed);
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [search]);

  // Borradores editables por fila { [id_inventario]: { price, stock, error, saved } }
  const [drafts, setDrafts] = useState({});
  const [savingRowId, setSavingRowId] = useState(null);
  const lastPositiveStockRef = useRef({});

  // Confirmación de borrado
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const idSucursal = activeSucursal?.id_sucursal ?? null;
  const isSucursalActive = Boolean(activeSucursal?.activo);

  const syncDraftsFromRows = useCallback((rows) => {
    const nextDrafts = {};
    for (const row of rows) {
      if (row.stock_disponible > 0) {
        lastPositiveStockRef.current[row.id_inventario] = row.stock_disponible;
      }
      nextDrafts[row.id_inventario] = {
        price: Number(row.precio_venta).toFixed(2),
        stock: String(row.stock_disponible),
        error: '',
        saved: false,
      };
    }
    setDrafts(nextDrafts);
  }, []);

  // Modo normal (sin búsqueda): paginación directa en servidor
  useEffect(() => {
    if (!idSucursal || !isSucursalActive || debouncedSearch) {
      return undefined;
    }

    const controller = new AbortController();
    const disponibleParam =
      filter === 'available' ? 'true' : filter === 'out' ? 'false' : undefined;

    (async () => {
      setIsLoading(true);
      setErrorMessage('');
      try {
        const data = await inventarioApi.listBySucursal(
          idSucursal,
          { page, limit: PAGE_SIZE, disponible: disponibleParam },
          { signal: controller.signal }
        );
        if (controller.signal.aborted) return;

        const nextPagination = data?.pagination;
        if (nextPagination) {
          if (nextPagination.total_pages > 0 && page > nextPagination.total_pages) {
            setPage(nextPagination.total_pages);
            return;
          }
          if (nextPagination.total_pages === 0 && page !== 1) {
            setPage(1);
            return;
          }
        }

        const rows = Array.isArray(data?.inventario) ? data.inventario : [];
        setPagedItems(rows);
        setResumen(
          data?.resumen || {
            total: rows.length,
            disponibles: 0,
            agotados: 0,
            ultima_actualizacion: null,
          }
        );
        setServerPagination(
          nextPagination || {
            page,
            limit: PAGE_SIZE,
            total: rows.length,
            total_pages: rows.length > 0 ? 1 : 0,
          }
        );
        syncDraftsFromRows(rows);
      } catch (err) {
        if (err?.name === 'AbortError') return;
        setErrorMessage(resolveError(err, 'notifications.stock.loadFailed'));
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    })();

    return () => controller.abort();
  }, [idSucursal, isSucursalActive, page, filter, debouncedSearch, reloadTick, syncDraftsFromRows, resolveError]);

  // Modo búsqueda NFD: carga el catálogo filtrado una sola vez (sin re-consultar al cambiar de página)
  const isSearchActive = Boolean(debouncedSearch);
  useEffect(() => {
    if (!idSucursal || !isSucursalActive || !isSearchActive) {
      return undefined;
    }

    const controller = new AbortController();
    const disponibleParam =
      filter === 'available' ? 'true' : filter === 'out' ? 'false' : undefined;

    (async () => {
      setIsLoading(true);
      setErrorMessage('');
      try {
        const allRows = [];
        let currentPage = 1;
        let totalPages = 1;
        let latestResumen = {
          total: 0,
          disponibles: 0,
          agotados: 0,
          ultima_actualizacion: null,
        };

        while (currentPage <= totalPages && currentPage <= MAX_SEARCH_PAGES) {
          const data = await inventarioApi.listBySucursal(
            idSucursal,
            { page: currentPage, limit: SEARCH_FETCH_LIMIT, disponible: disponibleParam },
            { signal: controller.signal }
          );
          if (controller.signal.aborted) return;

          if (currentPage === 1 && data?.resumen) {
            latestResumen = data.resumen;
          }
          const pageRows = Array.isArray(data?.inventario) ? data.inventario : [];
          allRows.push(...pageRows);
          totalPages = data?.pagination?.total_pages || 1;
          currentPage += 1;
        }

        setSearchCatalog({
          rows: allRows,
          truncated: totalPages > MAX_SEARCH_PAGES,
        });
        setResumen(latestResumen);
        syncDraftsFromRows(allRows);
      } catch (err) {
        if (err?.name === 'AbortError') return;
        setErrorMessage(resolveError(err, 'notifications.stock.loadFailed'));
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    })();

    return () => controller.abort();
  }, [idSucursal, isSucursalActive, filter, isSearchActive, reloadTick, syncDraftsFromRows, resolveError]);

  const searchResult = useMemo(() => {
    if (!debouncedSearch) return null;
    const needle = normalizeSearchText(debouncedSearch);
    const matched = searchCatalog.rows.filter((row) => {
      const haystack = normalizeSearchText(
        `${row.nombre_comercial} ${row.principio_activo} ${row.concentracion || ''} ${row.forma_farmaceutica || ''}`
      );
      return haystack.includes(needle);
    });
    const totalMatched = matched.length;
    const computedPages = totalMatched === 0 ? 0 : Math.ceil(totalMatched / PAGE_SIZE);
    const safePage = computedPages === 0 ? 1 : Math.min(page, computedPages);
    const startIdx = (safePage - 1) * PAGE_SIZE;
    return {
      items: matched.slice(startIdx, startIdx + PAGE_SIZE),
      pagination: {
        page: safePage,
        limit: PAGE_SIZE,
        total: totalMatched,
        total_pages: computedPages,
      },
    };
  }, [debouncedSearch, searchCatalog.rows, page]);

  const items = searchResult ? searchResult.items : pagedItems;
  const pagination = searchResult ? searchResult.pagination : serverPagination;

  const handleFilterChange = (nextFilter) => {
    setFilter(nextFilter);
    setPage(1);
  };

  const handleSearchChange = (value) => {
    setSearch(value);
    if (!value.trim()) {
      setDebouncedSearch('');
    }
    setPage(1);
  };

  const updateDraft = (idInventario, patch) => {
    setDrafts((prev) => ({
      ...prev,
      [idInventario]: {
        ...(prev[idInventario] || { price: '', stock: '0', error: '', saved: false }),
        ...patch,
      },
    }));
  };

  const handleSaveRow = async (product) => {
    if (!idSucursal || savingRowId !== null) return;

    const draft = drafts[product.id_inventario] || {
      price: Number(product.precio_venta).toFixed(2),
      stock: String(product.stock_disponible),
    };

    const priceCheck = validatePriceInput(draft.price, { allowDecimalComma: true });
    if (!priceCheck.ok) {
      updateDraft(product.id_inventario, { error: priceCheck.error, saved: false });
      return;
    }

    const stockCheck = validateStockInput(draft.stock);
    if (!stockCheck.ok) {
      updateDraft(product.id_inventario, { error: stockCheck.error, saved: false });
      return;
    }

    setSavingRowId(product.id_inventario);
    updateDraft(product.id_inventario, { error: '', saved: false });

    try {
      const res = await inventarioApi.upsertItem({
        id_sucursal: idSucursal,
        id_medicamento: product.id_medicamento,
        stock_disponible: stockCheck.value,
        precio_venta: priceCheck.value,
      });

      const updated = res?.item;
      if (updated) {
        if (updated.stock_disponible > 0) {
          lastPositiveStockRef.current[updated.id_inventario] = updated.stock_disponible;
        }
        setPagedItems((prev) =>
          prev.map((row) => (row.id_inventario === updated.id_inventario ? updated : row))
        );
        setSearchCatalog((prev) => ({
          ...prev,
          rows: prev.rows.map((row) =>
            row.id_inventario === updated.id_inventario ? updated : row
          ),
        }));
        if (updated.actualizado_en) {
          setResumen((prev) => ({ ...prev, ultima_actualizacion: updated.actualizado_en }));
        }
        updateDraft(updated.id_inventario, {
          price: Number(updated.precio_venta).toFixed(2),
          stock: String(updated.stock_disponible),
          error: '',
          saved: true,
        });

        const wasAvailable = product.stock_disponible > 0;
        const isNowAvailable = updated.stock_disponible > 0;
        if (wasAvailable !== isNowAvailable) {
          setResumen((prev) => ({
            ...prev,
            disponibles: prev.disponibles + (isNowAvailable ? 1 : -1),
            agotados: prev.agotados + (isNowAvailable ? -1 : 1),
          }));
          if (filter !== 'all') {
            setReloadTick((t) => t + 1);
          }
        }
      }
    } catch (err) {
      updateDraft(product.id_inventario, {
        error: resolveError(err, 'notifications.stock.saveRowFailed'),
        saved: false,
      });
    } finally {
      setSavingRowId(null);
    }
  };

  const handleToggleAvailable = async (product, nextAvailable) => {
    if (!idSucursal || savingRowId !== null) return;

    const draft = drafts[product.id_inventario];
    const priceCheck = validatePriceInput(
      draft?.price ?? Number(product.precio_venta).toFixed(2),
      { allowDecimalComma: true }
    );
    const safePrice = priceCheck.ok ? priceCheck.value : Number(product.precio_venta);
    const nextStock = nextAvailable
      ? Math.max(1, lastPositiveStockRef.current[product.id_inventario] || 1)
      : 0;

    setSavingRowId(product.id_inventario);
    updateDraft(product.id_inventario, { error: '', saved: false });

    try {
      const res = await inventarioApi.upsertItem({
        id_sucursal: idSucursal,
        id_medicamento: product.id_medicamento,
        stock_disponible: nextStock,
        precio_venta: safePrice,
      });
      const updated = res?.item;
      if (updated) {
        setPagedItems((prev) =>
          prev.map((row) => (row.id_inventario === updated.id_inventario ? updated : row))
        );
        setSearchCatalog((prev) => ({
          ...prev,
          rows: prev.rows.map((row) =>
            row.id_inventario === updated.id_inventario ? updated : row
          ),
        }));
        updateDraft(updated.id_inventario, {
          price: Number(updated.precio_venta).toFixed(2),
          stock: String(updated.stock_disponible),
          error: '',
          saved: true,
        });
        setReloadTick((t) => t + 1);
      }
    } catch (err) {
      updateDraft(product.id_inventario, {
        error: resolveError(err, 'notifications.stock.toggleAvailabilityFailed'),
        saved: false,
      });
    } finally {
      setSavingRowId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || !idSucursal || isDeleting) return;
    setIsDeleting(true);
    setDeleteError('');
    try {
      await inventarioApi.deleteItem(idSucursal, deleteTarget.id_inventario);
      setDeleteTarget(null);
      setReloadTick((t) => t + 1);
    } catch (err) {
      setDeleteError(resolveError(err, 'notifications.stock.deleteFailed'));
    } finally {
      setIsDeleting(false);
    }
  };

  const latestUpdateFromResumen = resumen?.ultima_actualizacion ?? null;
  const latestUpdateLabel = useMemo(() => {
    if (latestUpdateFromResumen) {
      return formatRelativeTimestamp(latestUpdateFromResumen, t, locale);
    }
    if (items.length === 0) return t('stock.noRecords');
    const timestamps = items
      .map((i) => (i.actualizado_en ? new Date(i.actualizado_en).getTime() : 0))
      .filter((tMs) => tMs > 0);
    if (timestamps.length === 0) return t('stock.noRecords');
    return formatRelativeTimestamp(new Date(Math.max(...timestamps)).toISOString(), t, locale);
  }, [latestUpdateFromResumen, items, t, locale]);

  const startItem =
    items.length === 0 || pagination.total === 0
      ? 0
      : Math.min((pagination.page - 1) * pagination.limit + 1, pagination.total);
  const endItem =
    items.length === 0 || pagination.total === 0
      ? 0
      : Math.min(startItem + items.length - 1, pagination.total);

  const visiblePages = useMemo(() => {
    const totalPages = pagination.total_pages;
    if (totalPages <= 1) return totalPages === 1 ? [1] : [];
    const current = pagination.page;
    const start = Math.max(1, current - 2);
    const end = Math.min(totalPages, current + 2);
    const list = [];
    for (let p = start; p <= end; p += 1) list.push(p);
    return list;
  }, [pagination.page, pagination.total_pages]);

  return (
    <Box>
      {/* HEADER DE PÁGINA */}
      <Flex justify="space-between" align="flex-start" wrap="wrap" gap={4} mb={6}>
        <Box>
          <Heading as="h1" size="lg" color="gray.900" mb={1}>
            {t('stock.title')}
          </Heading>
          <Text fontSize="sm" color="gray.500">
            {t('stock.subtitle')}
          </Text>
        </Box>
        <Button
          bg="brand.solid"
          color="white"
          _hover={{ bg: 'brand.solidHover' }}
          size="md"
          borderRadius="lg"
          fontWeight="600"
          onClick={() => navigate('/load-stock')}
        >
          <FiPlus />
          {t('stock.addProduct')}
        </Button>
      </Flex>

      {/* AVISO SI NO HAY SUCURSAL ACTIVA */}
      {!idSucursal && (
        <Box bg="white" border="1px solid" borderColor="gray.200" borderRadius="xl" p={8} textAlign="center">
          <Text fontWeight="700" color="gray.800" mb={1}>
            {t('notifications.stock.noBranchTitle')}
          </Text>
          <Text fontSize="sm" color="gray.500">
            {t('notifications.stock.noBranchDescription')}
          </Text>
        </Box>
      )}

      {idSucursal && !isSucursalActive && (
        <Box
          role="alert"
          bg="status.warningBg"
          border="1px solid"
          borderColor="status.warningBorder"
          borderRadius="xl"
          p={5}
          mb={6}
        >
          <Text fontWeight="700" fontSize="sm" color="status.warningFg" mb={1}>
            {t('notifications.stock.branchClosedTitle')}
          </Text>
          <Text fontSize="xs" color="status.warningFgMuted">
            {t('notifications.stock.branchClosedDescription', {
              branch: activeSucursal.nombre_sucursal,
            })}
          </Text>
        </Box>
      )}

      {idSucursal && isSucursalActive && (
        <>
          {/* BUSCADOR + FILTROS */}
          <Flex gap={4} mb={6} wrap="wrap" align="center">
            <InputGroup flex="1" minW="280px" startElement={<Icon color="gray.400"><FiSearch /></Icon>}>
              <Input
                aria-label={t('stock.searchAria')}
                bg="white"
                placeholder={t('stock.searchPlaceholder')}
                value={search}
                onChange={(e) => handleSearchChange(e.target.value)}
                borderColor="gray.200"
                borderRadius="lg"
                fontSize="sm"
              />
            </InputGroup>

            <HStack gap={2} wrap="wrap">
              <Button
                size="sm"
                h="40px"
                px={4}
                borderRadius="lg"
                bg={filter === 'all' ? 'brand.subtle' : 'white'}
                color={filter === 'all' ? 'brand.solid' : 'gray.600'}
                border="1px solid"
                borderColor={filter === 'all' ? 'transparent' : 'gray.200'}
                onClick={() => handleFilterChange('all')}
              >
                {t('stock.filterAll')}{' '}
                <Text as="span" ml={1.5} fontWeight="700">
                  {resumen.total}
                </Text>
              </Button>
              <Button
                size="sm"
                h="40px"
                px={4}
                borderRadius="lg"
                bg={filter === 'available' ? 'brand.subtle' : 'white'}
                color={filter === 'available' ? 'brand.solid' : 'gray.600'}
                border="1px solid"
                borderColor={filter === 'available' ? 'transparent' : 'gray.200'}
                onClick={() => handleFilterChange('available')}
              >
                {t('stock.filterAvailable')}{' '}
                <Text as="span" ml={1.5} fontWeight="700">
                  {resumen.disponibles}
                </Text>
              </Button>
              <Button
                size="sm"
                h="40px"
                px={4}
                borderRadius="lg"
                bg={filter === 'out' ? 'brand.subtle' : 'white'}
                color={filter === 'out' ? 'brand.solid' : 'gray.600'}
                border="1px solid"
                borderColor={filter === 'out' ? 'transparent' : 'gray.200'}
                onClick={() => handleFilterChange('out')}
              >
                {t('stock.filterOut')}{' '}
                <Text as="span" ml={1.5} fontWeight="700">
                  {resumen.agotados}
                </Text>
              </Button>
            </HStack>
          </Flex>

          {debouncedSearch && searchCatalog.truncated && (
            <Box
              role="status"
              bg="status.warningBg"
              border="1px solid"
              borderColor="status.warningBorder"
              borderRadius="xl"
              px={5}
              py={3}
              mb={4}
            >
              <Text fontSize="xs" color="status.warningFg">
                {t('notifications.stock.searchTruncated', {
                  limit: (MAX_SEARCH_PAGES * SEARCH_FETCH_LIMIT).toLocaleString(
                    locale === 'en' ? 'en-US' : 'es-VE'
                  ),
                })}
              </Text>
            </Box>
          )}

          {/* ERROR GLOBAL */}
          {errorMessage && (
            <Flex
              role="alert"
              bg="status.dangerBg"
              border="1px solid"
              borderColor="status.dangerBorder"
              borderRadius="xl"
              px={5}
              py={3.5}
              mb={5}
              align="center"
              justify="space-between"
              gap={4}
            >
              <Text fontSize="sm" color="status.dangerFg">
                {errorMessage}
              </Text>
              <Button
                size="xs"
                variant="outline"
                borderColor="status.dangerBorderStrong"
                color="status.dangerFg"
                onClick={() => setReloadTick((t) => t + 1)}
              >
                <FiRefreshCw />
                {t('notifications.common.retry')}
              </Button>
            </Flex>
          )}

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
              wrap="wrap"
              gap={2}
            >
              <Text fontWeight="700" fontSize="md" color="gray.800">
                {t('stock.inventoryHeading', {
                  pharmacy: farmacia?.nombre || t('stock.defaultPharmacyName'),
                  branch: activeSucursal.nombre_sucursal,
                })}
              </Text>
              <Text fontSize="xs" color="gray.400">
                {t('stock.lastUpdate', { time: latestUpdateLabel })}
              </Text>
            </Flex>

            {isLoading ? (
              <Center py={14} gap={3}>
                <Spinner size="md" color="brand.solid" />
                <Text fontSize="sm" color="gray.500">
                  {t('notifications.stock.loading')}
                </Text>
              </Center>
            ) : items.length === 0 ? (
              <Center py={14} px={6} flexDirection="column" textAlign="center" gap={3}>
                <Text fontWeight="700" color="gray.700">
                  {search.trim() || filter !== 'all'
                    ? t('stock.emptyFilteredTitle')
                    : t('stock.emptyBranchTitle')}
                </Text>
                <Text fontSize="xs" color="gray.500" maxW="360px">
                  {search.trim() || filter !== 'all'
                    ? t('stock.emptyFilteredDescription')
                    : t('stock.emptyBranchDescription')}
                </Text>
                {!search.trim() && filter === 'all' && (
                  <Button
                    size="sm"
                    bg="brand.solid"
                    color="white"
                    _hover={{ bg: 'brand.solidHover' }}
                    onClick={() => navigate('/load-stock')}
                  >
                    <FiPlus />
                    {t('stock.goToLoadStock')}
                  </Button>
                )}
              </Center>
            ) : (
              <Table.ScrollArea>
                <Table.Root size="md" interactive>
                  <Table.Header>
                    <Table.Row bg="transparent">
                      <Table.ColumnHeader color="gray.400" fontSize="xs" py={3.5}>
                        {t('stock.colProduct')}
                      </Table.ColumnHeader>
                      <Table.ColumnHeader color="gray.400" fontSize="xs" py={3.5}>
                        {t('stock.colPresentation')}
                      </Table.ColumnHeader>
                      <Table.ColumnHeader color="gray.400" fontSize="xs" py={3.5}>
                        {t('stock.colStock')}
                      </Table.ColumnHeader>
                      <Table.ColumnHeader color="gray.400" fontSize="xs" py={3.5}>
                        {t('stock.colPrice')}
                      </Table.ColumnHeader>
                      <Table.ColumnHeader color="gray.400" fontSize="xs" py={3.5}>
                        {t('stock.colAvailability')}
                      </Table.ColumnHeader>
                      <Table.ColumnHeader color="gray.400" fontSize="xs" py={3.5}>
                        {t('stock.colActions')}
                      </Table.ColumnHeader>
                    </Table.Row>
                  </Table.Header>

                  <Table.Body>
                    {items.map((product) => {
                      const draft = drafts[product.id_inventario] || {
                        price: Number(product.precio_venta).toFixed(2),
                        stock: String(product.stock_disponible),
                        error: '',
                        saved: false,
                      };
                      const isAvailable = product.stock_disponible > 0;
                      const isRowSaving = savingRowId === product.id_inventario;
                      const isDirty =
                        draft.price !== Number(product.precio_venta).toFixed(2) ||
                        draft.stock !== String(product.stock_disponible);

                      return (
                        <Table.Row key={product.id_inventario}>
                          <Table.Cell py={3.5}>
                            <HStack gap={2} mb={0.5}>
                              <Text fontWeight="600" fontSize="sm" color="gray.800">
                                {product.nombre_comercial}
                              </Text>
                              {product.requiere_recipe && (
                                <Badge colorPalette="orange" variant="subtle" size="sm">
                                  {t('stock.prescriptionBadge')}
                                </Badge>
                              )}
                            </HStack>
                            <Text fontSize="xs" color="gray.500">
                              {product.principio_activo}
                            </Text>
                            {draft.error && (
                              <Text fontSize="xs" color="red.600" mt={1}>
                                {draft.error}
                              </Text>
                            )}
                          </Table.Cell>

                          <Table.Cell fontSize="sm" color="gray.600">
                            {[product.concentracion, product.forma_farmaceutica]
                              .filter(Boolean)
                              .join(' · ') || '—'}
                          </Table.Cell>

                          <Table.Cell>
                            <Input
                              aria-label={t('stock.stockAria', {
                                product: product.nombre_comercial,
                              })}
                              value={draft.stock}
                              onChange={(e) =>
                                updateDraft(product.id_inventario, {
                                  stock: e.target.value,
                                  error: '',
                                  saved: false,
                                })
                              }
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleSaveRow(product);
                              }}
                              disabled={isRowSaving}
                              size="sm"
                              w="80px"
                              borderRadius="md"
                              borderColor="gray.200"
                              fontWeight="500"
                            />
                          </Table.Cell>

                          <Table.Cell>
                            <Input
                              aria-label={t('stock.priceAria', {
                                product: product.nombre_comercial,
                              })}
                              value={draft.price}
                              onChange={(e) =>
                                updateDraft(product.id_inventario, {
                                  price: e.target.value,
                                  error: '',
                                  saved: false,
                                })
                              }
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleSaveRow(product);
                              }}
                              disabled={isRowSaving}
                              size="sm"
                              w="96px"
                              borderRadius="md"
                              borderColor={draft.error ? 'red.400' : 'gray.200'}
                              fontWeight="500"
                            />
                          </Table.Cell>

                          <Table.Cell>
                            <Switch.Root
                              colorPalette="green"
                              gap={2.5}
                              checked={isAvailable}
                              disabled={isRowSaving}
                              onCheckedChange={(e) => handleToggleAvailable(product, e.checked)}
                            >
                              <Switch.HiddenInput />
                              <Switch.Control>
                                <Switch.Thumb />
                              </Switch.Control>
                              <Switch.Label
                                fontSize="xs"
                                fontWeight="600"
                                color={isAvailable ? 'green.600' : 'red.500'}
                              >
                                {isAvailable ? t('common.available') : t('common.outOfStock')}
                              </Switch.Label>
                            </Switch.Root>
                          </Table.Cell>

                          <Table.Cell>
                            <HStack gap={1.5}>
                              <Button
                                size="xs"
                                bg={isDirty ? 'brand.solid' : 'gray.100'}
                                color={isDirty ? 'white' : 'gray.600'}
                                _hover={{ bg: isDirty ? 'brand.solidHover' : 'gray.200' }}
                                disabled={!isDirty || isRowSaving}
                                loading={isRowSaving}
                                onClick={() => handleSaveRow(product)}
                              >
                                <FiCheck />
                                {t('common.save')}
                              </Button>

                              {draft.saved && !isDirty && (
                                <Badge colorPalette="green" variant="subtle" size="sm">
                                  {t('notifications.common.saved')}
                                </Badge>
                              )}

                              <IconButton
                                aria-label={t('stock.deleteAria', {
                                  product: product.nombre_comercial,
                                })}
                                variant="ghost"
                                size="sm"
                                color="gray.500"
                                _hover={{ color: 'red.600', bg: 'red.50' }}
                                disabled={isRowSaving}
                                onClick={() => {
                                  setDeleteError('');
                                  setDeleteTarget(product);
                                }}
                              >
                                <FiTrash2 />
                              </IconButton>
                            </HStack>
                          </Table.Cell>
                        </Table.Row>
                      );
                    })}
                  </Table.Body>
                </Table.Root>
              </Table.ScrollArea>
            )}

            {/* PAGINACIÓN */}
            <Flex
              justify="space-between"
              align="center"
              px={6}
              py={4}
              borderTop="1px solid"
              borderColor="gray.100"
              wrap="wrap"
              gap={3}
            >
              <Text fontSize="xs" color="gray.500">
                {t('stock.showingRange', {
                  start: startItem,
                  end: endItem,
                  total: pagination.total,
                })}
              </Text>

              {pagination.total_pages > 1 && (
                <HStack gap={1}>
                  <IconButton
                    aria-label={t('stock.prevPageAria')}
                    size="xs"
                    variant="ghost"
                    color="gray.500"
                    disabled={pagination.page <= 1 || isLoading}
                    onClick={() => setPage(Math.max(1, pagination.page - 1))}
                  >
                    <FiChevronLeft />
                  </IconButton>

                  {visiblePages.map((p) => (
                    <Button
                      key={p}
                      size="xs"
                      bg={p === pagination.page ? 'brand.subtle' : 'transparent'}
                      color={p === pagination.page ? 'brand.solid' : 'gray.600'}
                      fontWeight={p === pagination.page ? '700' : '500'}
                      variant={p === pagination.page ? 'solid' : 'ghost'}
                      disabled={isLoading}
                      onClick={() => setPage(p)}
                    >
                      {p}
                    </Button>
                  ))}

                  <IconButton
                    aria-label={t('stock.nextPageAria')}
                    size="xs"
                    variant="ghost"
                    color="gray.500"
                    disabled={pagination.page >= pagination.total_pages || isLoading}
                    onClick={() => setPage(Math.min(pagination.total_pages, pagination.page + 1))}
                  >
                    <FiChevronRight />
                  </IconButton>
                </HStack>
              )}
            </Flex>
          </Box>

          {/* NOTA INFERIOR */}
          <Flex justify="space-between" align="center" mt={4} px={1} pr={16}>
            <Text fontSize="xs" color="gray.500">
              {t('stock.footerNote')}
            </Text>
            <Text fontSize="xs" fontWeight="600" color="brand.solid">
              {t('stock.onlyMyInventory')}
            </Text>
          </Flex>
        </>
      )}

      {/* MODAL DE CONFIRMACIÓN DE BORRADO */}
      <Dialog.Root
        open={Boolean(deleteTarget)}
        onOpenChange={(e) => {
          if (!e.open && !isDeleting) {
            setDeleteTarget(null);
            setDeleteError('');
          }
        }}
      >
        <Portal>
          <Dialog.Backdrop />
          <Dialog.Positioner>
            <Dialog.Content borderRadius="xl" p={2}>
              <Dialog.Header>
                <Dialog.Title fontSize="md" fontWeight="700" color="gray.900">
                  {t('stock.deleteModalTitle')}
                </Dialog.Title>
              </Dialog.Header>
              <Dialog.Body>
                <Text fontSize="sm" color="gray.600" lineHeight="tall">
                  {t('stock.deleteModalBodyBefore')}{' '}
                  <Text as="span" fontWeight="700" color="gray.900">
                    {deleteTarget?.nombre_comercial}
                  </Text>{' '}
                  {t('stock.deleteModalBodyMiddle', {
                    branch: activeSucursal?.nombre_sucursal || '',
                  })}
                </Text>
                {deleteError && (
                  <Text fontSize="xs" color="red.600" mt={3}>
                    {deleteError}
                  </Text>
                )}
              </Dialog.Body>
              <Dialog.Footer gap={2}>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={isDeleting}
                  onClick={() => setDeleteTarget(null)}
                >
                  {t('common.cancel')}
                </Button>
                <Button
                  size="sm"
                  colorPalette="red"
                  loading={isDeleting}
                  disabled={isDeleting}
                  onClick={handleConfirmDelete}
                >
                  {t('common.delete')}
                </Button>
              </Dialog.Footer>
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>
    </Box>
  );
}

export const StockView = () => {
  const { farmacia, activeSucursal } = useAuth();
  return (
    <StockBranchPanel
      key={activeSucursal?.id_sucursal ?? 'none'}
      farmacia={farmacia}
      activeSucursal={activeSucursal}
    />
  );
};
