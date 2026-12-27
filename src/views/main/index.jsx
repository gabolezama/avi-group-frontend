import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import {
  Badge,
  Box,
  Button,
  Flex,
  Grid,
  Heading,
  HStack,
  Icon,
  Spinner,
  Table,
  Text,
} from '@chakra-ui/react';
import {
  FiArrowRight,
  FiArrowUpRight,
  FiPlus,
  FiRefreshCw,
  FiUpload,
} from 'react-icons/fi';
import { HiSparkles } from 'react-icons/hi2';
import { useAuth } from '../../context/authContext';
import { useI18n } from '../../i18n/i18nContext';
import { inventarioApi } from '../../services/api';

function formatRelativeDate(isoDate, t, locale) {
  if (!isoDate) return t('main.noRecords');
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return t('main.noRecords');

  const diffMs = Date.now() - parsed.getTime();
  const diffMins = Math.floor(diffMs / 60_000);
  if (diffMins < 1) return t('main.justNow');
  if (diffMins < 60) return t('main.minutesAgo', { count: diffMins });
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return t('main.hoursAgo', { count: diffHours });
  return parsed.toLocaleDateString(locale === 'en' ? 'en-US' : 'es-VE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

const EMPTY_RESUMEN = {
  total: 0,
  disponibles: 0,
  agotados: 0,
  ultima_actualizacion: null,
};

export const MainView = () => {
  const { farmacia, user, activeSucursal } = useAuth();
  const { t, locale, resolveError } = useI18n();
  const numberLocale = locale === 'en' ? 'en-US' : 'es-VE';
  const idSucursal = activeSucursal?.id_sucursal ?? null;
  const isSucursalActive = Boolean(activeSucursal?.activo);

  const [reloadTick, setReloadTick] = useState(0);
  const fetchKey = idSucursal && isSucursalActive ? `${idSucursal}:${reloadTick}` : null;

  const [metricsState, setMetricsState] = useState({
    key: null,
    resumen: EMPTY_RESUMEN,
    items: [],
    error: '',
  });

  const establishmentName = farmacia?.nombre || user?.nombre || t('common.yourEstablishment');
  const branchLabel = activeSucursal?.nombre_sucursal || establishmentName;

  useEffect(() => {
    if (!fetchKey || !idSucursal) {
      return undefined;
    }

    const controller = new AbortController();

    (async () => {
      try {
        const data = await inventarioApi.listBySucursal(
          idSucursal,
          { page: 1, limit: 5, sort: 'recent' },
          { signal: controller.signal }
        );
        if (controller.signal.aborted) return;
        setMetricsState({
          key: fetchKey,
          resumen: data?.resumen || EMPTY_RESUMEN,
          items: Array.isArray(data?.inventario) ? data.inventario : [],
          error: '',
        });
      } catch (err) {
        if (err?.name === 'AbortError') return;
        setMetricsState({
          key: fetchKey,
          resumen: EMPTY_RESUMEN,
          items: [],
          error: resolveError(err, 'notifications.main.loadMetricsFailed'),
        });
      }
    })();

    return () => controller.abort();
  }, [fetchKey, idSucursal, resolveError]);

  const isLoading = Boolean(fetchKey && metricsState.key !== fetchKey);
  const resumen = fetchKey && metricsState.key === fetchKey ? metricsState.resumen : EMPTY_RESUMEN;
  const recentItems = fetchKey && metricsState.key === fetchKey ? metricsState.items : [];
  const errorMessage = fetchKey && metricsState.key === fetchKey ? metricsState.error : '';

  const activePct =
    resumen.total > 0 ? Math.round((resumen.disponibles / resumen.total) * 100) : 0;

  return (
    <Box>
      {/* HEADER */}
      <Flex justify="space-between" align="flex-start" wrap="wrap" gap={4} mb={6}>
        <Box>
          <Heading as="h1" size="lg" color="gray.900" mb={1}>
            {t('main.title')}
          </Heading>
          <Text fontSize="sm" color="gray.500">
            {t('main.subtitle', {
              establishment: establishmentName,
              branchSuffix: activeSucursal ? ` · ${activeSucursal.nombre_sucursal}` : '',
            })}
          </Text>
        </Box>

        <HStack
          bg="brand.subtle"
          color="brand.solid"
          px={3}
          py={1.5}
          borderRadius="full"
          fontSize="xs"
          fontWeight="600"
          gap={1.5}
        >
          <Box w="6px" h="6px" borderRadius="full" bg="brand.solid" />
          <Text>{t('main.privateSpaceBadge')}</Text>
        </HStack>
      </Flex>

      {(!idSucursal || !isSucursalActive) && (
        <Box
          role="alert"
          bg="status.warningBg"
          border="1px solid"
          borderColor="status.warningBorder"
          borderRadius="xl"
          p={4}
          mb={5}
        >
          <Text fontSize="sm" fontWeight="600" color="status.warningFg">
            {!idSucursal
              ? t('notifications.main.noBranch')
              : t('notifications.main.branchClosed', {
                  branch: activeSucursal.nombre_sucursal,
                })}
          </Text>
        </Box>
      )}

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
          wrap="wrap"
        >
          <Text fontSize="sm" color="status.dangerFg">
            {errorMessage}
          </Text>
          <Button
            type="button"
            size="xs"
            variant="outline"
            borderColor="status.dangerBorder"
            color="status.dangerFg"
            onClick={() => setReloadTick((t) => t + 1)}
          >
            <FiRefreshCw />
            {t('notifications.common.retry')}
          </Button>
        </Flex>
      )}

      {/* 3 KPI CARDS (semánticas con <Link> para teclado y lectores de pantalla) */}
      <Grid templateColumns={{ base: '1fr', md: 'repeat(3, 1fr)' }} gap={5} mb={5}>
        <Box
          as={Link}
          to="/stock"
          display="block"
          textDecoration="none"
          bg="white"
          p={5}
          borderRadius="xl"
          border="1px solid"
          borderColor="gray.200"
          _hover={{ borderColor: 'blue.300' }}
          _focusVisible={{ outline: '2px solid', outlineColor: 'brand.solid', outlineOffset: '2px' }}
        >
          <Text fontSize="xs" fontWeight="500" color="gray.500" mb={2}>
            {t('main.kpiAvailableTitle')}
          </Text>
          <Flex justify="space-between" align="center" mb={3}>
            <Text fontSize="2xl" color="gray.900" fontWeight="700" lineHeight="1.2">
              {isLoading ? '—' : resumen.disponibles.toLocaleString(numberLocale)}
            </Text>
            <Icon color="brand.solid" boxSize="18px" aria-hidden="true">
              <FiArrowUpRight />
            </Icon>
          </Flex>
          <Text fontSize="xs" fontWeight="600" color="brand.solid">
            {isLoading
              ? t('notifications.main.loadingInventory')
              : t('main.kpiCatalogCount', {
                  count: resumen.total.toLocaleString(numberLocale),
                })}
          </Text>
        </Box>

        <Box
          as={Link}
          to="/stock"
          display="block"
          textDecoration="none"
          bg="white"
          p={5}
          borderRadius="xl"
          border="1px solid"
          borderColor="gray.200"
          _hover={{ borderColor: 'orange.300' }}
          _focusVisible={{ outline: '2px solid', outlineColor: 'brand.solid', outlineOffset: '2px' }}
        >
          <Text fontSize="xs" fontWeight="500" color="gray.500" mb={2}>
            {t('main.kpiOutOfStockTitle')}
          </Text>
          <Flex justify="space-between" align="center" mb={3}>
            <Text fontSize="2xl" color="gray.900" fontWeight="700" lineHeight="1.2">
              {isLoading ? '—' : resumen.agotados.toLocaleString(numberLocale)}
            </Text>
            <Icon
              color={resumen.agotados > 0 ? 'status.warningAccent' : 'brand.accent'}
              boxSize="18px"
              aria-hidden="true"
            >
              <FiArrowUpRight />
            </Icon>
          </Flex>
          <Text
            fontSize="xs"
            fontWeight="600"
            color={resumen.agotados > 0 ? 'status.warningAccent' : 'brand.accent'}
          >
            {isLoading
              ? t('notifications.main.calculating')
              : resumen.agotados > 0
                ? t('main.kpiNeedsRestock')
                : t('main.kpiAllAvailable')}
          </Text>
        </Box>

        <Box
          as={Link}
          to="/stock"
          display="block"
          textDecoration="none"
          bg="white"
          p={5}
          borderRadius="xl"
          border="1px solid"
          borderColor="gray.200"
          _hover={{ borderColor: 'green.300' }}
          _focusVisible={{ outline: '2px solid', outlineColor: 'brand.solid', outlineOffset: '2px' }}
        >
          <Text fontSize="xs" fontWeight="500" color="gray.500" mb={2}>
            {t('main.kpiLastUpdateTitle')}
          </Text>
          <Flex justify="space-between" align="center" mb={3}>
            <Text fontSize="2xl" color="gray.900" fontWeight="700" lineHeight="1.2">
              {isLoading ? '—' : formatRelativeDate(resumen.ultima_actualizacion, t, locale)}
            </Text>
            <Icon color="brand.accent" boxSize="18px" aria-hidden="true">
              <FiArrowUpRight />
            </Icon>
          </Flex>
          <Text fontSize="xs" fontWeight="600" color="brand.accent">
            {resumen.ultima_actualizacion ? t('main.kpiSynced') : t('main.kpiNoUploadsYet')}
          </Text>
        </Box>
      </Grid>

      {/* ACCIONES RÁPIDAS (?mode=single | ?mode=bulk) */}
      <Grid templateColumns={{ base: '1fr', md: 'repeat(2, 1fr)' }} gap={5} mb={6}>
        <Flex
          as={Link}
          to="/load-stock?mode=single"
          textDecoration="none"
          bg="brand.surface"
          border="1px solid"
          borderColor="brand.border"
          borderRadius="xl"
          p={4}
          align="center"
          justify="space-between"
          _hover={{ bg: 'brand.subtleHover' }}
          _focusVisible={{ outline: '2px solid', outlineColor: 'brand.solid', outlineOffset: '2px' }}
        >
          <HStack gap={4}>
            <Flex
              w="42px"
              h="42px"
              borderRadius="lg"
              bg="white"
              color="brand.solid"
              align="center"
              justify="center"
              border="1px solid"
              borderColor="brand.border"
              flexShrink={0}
            >
              <FiPlus size={18} aria-hidden="true" />
            </Flex>
            <Box>
              <Text fontWeight="700" fontSize="sm" color="brand.solid">
                {t('main.quickSingleTitle')}
              </Text>
              <Text fontSize="xs" color="gray.500">
                {t('main.quickSingleSubtitle')}
              </Text>
            </Box>
          </HStack>
          <Icon color="brand.solid" boxSize="18px" aria-hidden="true">
            <FiArrowRight />
          </Icon>
        </Flex>

        <Flex
          as={Link}
          to="/load-stock?mode=bulk"
          textDecoration="none"
          bg="brand.surface"
          border="1px solid"
          borderColor="brand.border"
          borderRadius="xl"
          p={4}
          align="center"
          justify="space-between"
          _hover={{ bg: 'brand.subtleHover' }}
          _focusVisible={{ outline: '2px solid', outlineColor: 'brand.solid', outlineOffset: '2px' }}
        >
          <HStack gap={4}>
            <Flex
              w="42px"
              h="42px"
              borderRadius="lg"
              bg="white"
              color="brand.solid"
              align="center"
              justify="center"
              border="1px solid"
              borderColor="brand.border"
              flexShrink={0}
            >
              <FiUpload size={18} aria-hidden="true" />
            </Flex>
            <Box>
              <Text fontWeight="700" fontSize="sm" color="brand.solid">
                {t('main.quickBulkTitle')}
              </Text>
              <Text fontSize="xs" color="gray.500">
                {t('main.quickBulkSubtitle')}
              </Text>
            </Box>
          </HStack>
          <Icon color="brand.solid" boxSize="18px" aria-hidden="true">
            <FiArrowRight />
          </Icon>
        </Flex>
      </Grid>

      {/* ACTIVIDAD RECIENTE + SALUD DE DISPONIBILIDAD */}
      <Grid templateColumns={{ base: '1fr', lg: '1.75fr 1fr' }} gap={5} alignItems="start">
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
              <Heading as="h2" fontWeight="700" fontSize="md" color="gray.800">
                {t('main.recentTitle')}
              </Heading>
              <Text fontSize="xs" color="gray.500">
                {t('main.recentSubtitle', { branch: branchLabel })}
              </Text>
            </Box>

            <Button
              as={Link}
              to="/stock"
              variant="ghost"
              size="xs"
              color="brand.solid"
              fontWeight="600"
            >
              {t('main.viewMyStock')} <FiArrowRight />
            </Button>
          </Flex>

          {isLoading ? (
            <Flex py={10} justify="center" align="center" gap={3}>
              <Spinner size="sm" color="brand.solid" />
              <Text fontSize="sm" color="gray.500">
                {t('notifications.main.loadingRecentActivity')}
              </Text>
            </Flex>
          ) : recentItems.length === 0 ? (
            <Box px={6} py={8} textAlign="center">
              <Text fontSize="sm" color="gray.500" mb={3}>
                {t('main.emptyBranch')}
              </Text>
              <Button
                as={Link}
                to="/load-stock?mode=bulk"
                size="xs"
                bg="brand.solid"
                color="white"
                _hover={{ bg: 'brand.solidHover' }}
              >
                {t('main.uploadInventory')}
              </Button>
            </Box>
          ) : (
            <Table.ScrollArea>
              <Table.Root size="sm">
                <Table.Header>
                  <Table.Row bg="app.canvas">
                    <Table.ColumnHeader color="gray.500" fontSize="xs" py={3}>
                      {t('main.tableProduct')}
                    </Table.ColumnHeader>
                    <Table.ColumnHeader color="gray.500" fontSize="xs" py={3}>
                      {t('main.tableStatusPrice')}
                    </Table.ColumnHeader>
                    <Table.ColumnHeader color="gray.500" fontSize="xs" py={3}>
                      {t('main.tableUpdated')}
                    </Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {recentItems.map((item) => {
                    const isAvailable = Number(item.stock_disponible) > 0;
                    return (
                      <Table.Row key={item.id_inventario}>
                        <Table.Cell py={3.5} fontWeight="600" fontSize="sm" color="gray.800">
                          {item.nombre_comercial}
                          {item.concentracion ? ` ${item.concentracion}` : ''}
                        </Table.Cell>
                        <Table.Cell py={3.5} fontSize="xs" fontWeight="500">
                          <HStack gap={2}>
                            <Badge
                              bg={isAvailable ? 'status.successSubtle' : 'status.dangerSubtle'}
                              color={isAvailable ? 'status.successFg' : 'status.dangerFg'}
                              borderRadius="full"
                              px={2}
                              py={0.5}
                              fontSize="xs"
                              textTransform="none"
                            >
                              {isAvailable
                                ? t('main.availableWithCount', { count: item.stock_disponible })
                                : t('common.outOfStock')}
                            </Badge>
                            <Text color="gray.600">
                              ${Number(item.precio_venta).toFixed(2)}
                            </Text>
                          </HStack>
                        </Table.Cell>
                        <Table.Cell py={3.5} fontSize="xs" color="gray.500">
                          {formatRelativeDate(item.actualizado_en, t, locale)}
                        </Table.Cell>
                      </Table.Row>
                    );
                  })}
                </Table.Body>
              </Table.Root>
            </Table.ScrollArea>
          )}

          <Box px={6} py={3} borderTop="1px solid" borderColor="gray.100">
            <Text fontSize="xs" color="gray.500">
              {t('main.activityFooter')}
            </Text>
          </Box>
        </Box>

        {/* CARD SALUD DE INVENTARIO / AVI */}
        <Box
          bg="brand.infoBg"
          border="1px solid"
          borderColor="brand.infoBorder"
          borderRadius="xl"
          p={6}
        >
          <Flex justify="space-between" align="center" mb={4}>
            <HStack gap={1.5} color="brand.solid" fontWeight="700" fontSize="sm">
              <HiSparkles size={16} aria-hidden="true" />
              <Text>{t('main.aviAvailabilityTitle')}</Text>
            </HStack>
            <Badge
              bg={isSucursalActive ? 'status.successSubtle' : 'status.dangerSubtle'}
              color={isSucursalActive ? 'status.successFg' : 'status.dangerFg'}
              borderRadius="full"
              px={2.5}
              py={0.5}
              fontSize="xs"
              fontWeight="600"
              textTransform="none"
            >
              {isSucursalActive ? t('main.branchActive') : t('main.branchClosed')}
            </Badge>
          </Flex>

          <Heading as="h2" fontWeight="700" fontSize="md" color="gray.900" mb={4}>
            {t('main.catalogReadyTitle')}
          </Heading>

          <HStack align="baseline" gap={3} mb={3}>
            <Text fontSize="3xl" fontWeight="800" color="brand.solid" lineHeight="1">
              {isLoading ? '—' : `${activePct}%`}
            </Text>
            <Text fontSize="xs" color="gray.600" lineHeight="short">
              <Text as="span" fontWeight="700" color="gray.800">
                {t('main.productsAvailableRatio', {
                  available: resumen.disponibles,
                  total: resumen.total,
                })}
              </Text>{' '}
              {t('main.productsAvailableTail')}
            </Text>
          </HStack>

          <Box
            role="progressbar"
            aria-label={t('main.progressAria')}
            aria-valuenow={activePct}
            aria-valuemin={0}
            aria-valuemax={100}
            w="100%"
            h="6px"
            bg="brand.infoBorder"
            borderRadius="full"
            overflow="hidden"
            mb={4}
          >
            <Box w={`${activePct}%`} h="100%" bg="brand.solid" borderRadius="full" />
          </Box>

          <Text fontSize="xs" color="gray.600" lineHeight="tall" mb={4}>
            {t('main.aviDescription')}
          </Text>

          <Button
            as={Link}
            to="/messages"
            variant="plain"
            p={0}
            h="auto"
            fontSize="xs"
            fontWeight="700"
            color="brand.solid"
          >
            {t('main.goToMessages')} <FiArrowRight />
          </Button>
        </Box>
      </Grid>
    </Box>
  );
};

export default MainView;
