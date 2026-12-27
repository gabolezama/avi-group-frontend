import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Badge,
  Box,
  Button,
  Flex,
  Grid,
  Heading,
  HStack,
  Icon,
  IconButton,
  Input,
  InputGroup,
  Spinner,
  Switch,
  Text,
  VStack,
} from '@chakra-ui/react';
import {
  FiAlertCircle,
  FiArrowUp,
  FiCheck,
  FiCpu,
  FiRefreshCw,
  FiSearch,
  FiSend,
  FiUserCheck,
  FiX,
} from 'react-icons/fi';
import { HiSparkles } from 'react-icons/hi2';
import { useAuth } from '../../context/authContext';
import { mensajesApi } from '../../services/api';
import { normalizeSearchText } from '../../utils/textSearch';

function formatShortTime(isoString) {
  if (!isoString) return '';
  const dt = new Date(isoString);
  if (Number.isNaN(dt.getTime())) return '';
  return dt.toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit' });
}

function MessagesBranchPanel({ farmacia, user, activeSucursal }) {
  const idSucursal = activeSucursal?.id_sucursal ?? null;
  const isSucursalActive = Boolean(activeSucursal?.activo);
  const establishmentName = farmacia?.nombre || user?.nombre || 'tu establecimiento';

  // --- Conversaciones y mensajes ---
  const [reloadTick, setReloadTick] = useState(0);
  const listKey = idSucursal && isSucursalActive ? `${idSucursal}:${reloadTick}` : null;
  const [listState, setListState] = useState({
    key: null,
    conversations: [],
    error: '',
  });
  const [selectedId, setSelectedId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  // --- Detalle de conversación activa ---
  const [threadReloadTick, setThreadReloadTick] = useState(0);
  const [threadState, setThreadState] = useState({
    key: null,
    messages: [],
    error: '',
  });

  // --- Handoff y respuesta de operador ---
  const [isUpdatingMode, setIsUpdatingMode] = useState(false);
  const [operatorInput, setOperatorInput] = useState('');
  const [isSendingReply, setIsSendingReply] = useState(false);
  const [chatActionError, setChatActionError] = useState('');

  // --- Copiloto AVI (Preview -> Confirm obligatorio) ---
  const [copilotInput, setCopilotInput] = useState('');
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const [isConfirmLoading, setIsConfirmLoading] = useState(false);
  const [copilotError, setCopilotError] = useState('');
  const [pendingProposal, setPendingProposal] = useState(null);
  const [confirmedProposal, setConfirmedProposal] = useState(null);

  // Cargar lista de conversaciones
  useEffect(() => {
    if (!listKey || !idSucursal) return undefined;
    const controller = new AbortController();

    (async () => {
      try {
        const res = await mensajesApi.listConversaciones(idSucursal, {
          limit: 50,
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        setListState({
          key: listKey,
          conversations: Array.isArray(res?.conversaciones) ? res.conversaciones : [],
          error: '',
        });
      } catch (err) {
        if (err?.name === 'AbortError') return;
        setListState({
          key: listKey,
          conversations: [],
          error: err?.message || 'No se pudieron cargar las conversaciones.',
        });
      }
    })();

    return () => controller.abort();
  }, [listKey, idSucursal]);

  const isLoadingList = Boolean(listKey && listState.key !== listKey);
  const conversations = useMemo(
    () => (listKey && listState.key === listKey ? listState.conversations : []),
    [listKey, listState]
  );
  const listError = listKey && listState.key === listKey ? listState.error : '';

  const filteredConversations = useMemo(() => {
    const queryNorm = normalizeSearchText(searchQuery);
    if (!queryNorm) return conversations;
    return conversations.filter((conv) =>
      normalizeSearchText(
        `${conv.patient_name || ''} ${conv.patient_phone || ''} ${conv.last_message_preview || ''}`
      ).includes(queryNorm)
    );
  }, [conversations, searchQuery]);

  const activeConv = useMemo(() => {
    if (conversations.length === 0) return null;
    return (
      conversations.find((c) => c.id_conversacion === selectedId) ||
      filteredConversations[0] ||
      conversations[0]
    );
  }, [conversations, filteredConversations, selectedId]);

  const activeConvId = activeConv?.id_conversacion ?? null;
  const activeConvIdRef = useRef(activeConvId);
  const threadKey = activeConvId ? `${activeConvId}:${threadReloadTick}` : null;

  useEffect(() => {
    activeConvIdRef.current = activeConvId;
  }, [activeConvId]);

  // Cargar mensajes de la conversación activa
  useEffect(() => {
    if (!threadKey || !activeConvId) return undefined;
    const controller = new AbortController();

    (async () => {
      try {
        const res = await mensajesApi.getConversacion(activeConvId, {
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        setThreadState({
          key: threadKey,
          messages: Array.isArray(res?.mensajes) ? res.mensajes : [],
          error: '',
        });
      } catch (err) {
        if (err?.name === 'AbortError') return;
        setThreadState({
          key: threadKey,
          messages: [],
          error: err?.message || 'No se pudieron cargar los mensajes de esta conversación.',
        });
      }
    })();

    return () => controller.abort();
  }, [threadKey, activeConvId]);

  const isLoadingThread = Boolean(threadKey && threadState.key !== threadKey);
  const activeMessages = threadKey && threadState.key === threadKey ? threadState.messages : [];
  const threadError = threadKey && threadState.key === threadKey ? threadState.error : '';

  const isAutoBot = activeConv?.mode === 'bot';

  const updateConversationInList = (updatedConv) => {
    if (!updatedConv?.id_conversacion) return;
    setListState((prev) => ({
      ...prev,
      conversations: prev.conversations.map((c) =>
        c.id_conversacion === updatedConv.id_conversacion ? updatedConv : c
      ),
    }));
  };

  const handleSetMode = async (nextMode) => {
    if (!activeConv || isUpdatingMode) return;
    setChatActionError('');
    setIsUpdatingMode(true);
    try {
      const res = await mensajesApi.setMode(activeConv.id_conversacion, nextMode);
      if (res?.conversacion) {
        updateConversationInList(res.conversacion);
      }
    } catch (err) {
      setChatActionError(err?.message || 'No se pudo actualizar el modo de atención.');
    } finally {
      setIsUpdatingMode(false);
    }
  };

  const handleSendOperatorReply = async (e) => {
    e.preventDefault();
    if (!activeConv || isSendingReply) return;
    const cleanText = operatorInput.trim();
    if (!cleanText) return;

    const sentConvId = activeConv.id_conversacion;
    const sentThreadKey = threadKey;

    setChatActionError('');
    setIsSendingReply(true);
    try {
      const res = await mensajesApi.sendOperatorMessage(sentConvId, cleanText);
      if (res?.conversacion) {
        updateConversationInList(res.conversacion);
      }
      if (res?.mensaje) {
        setThreadState((prev) =>
          prev.key === sentThreadKey
            ? {
                ...prev,
                messages: [...prev.messages, res.mensaje],
              }
            : prev
        );
      }
      if (activeConvIdRef.current === sentConvId) {
        setOperatorInput('');
      }
    } catch (err) {
      if (activeConvIdRef.current === sentConvId) {
        setChatActionError(err?.message || 'No se pudo enviar tu respuesta.');
      }
    } finally {
      setIsSendingReply(false);
    }
  };

  const handleCopilotPreviewSubmit = async (e) => {
    e.preventDefault();
    if (!idSucursal || !isSucursalActive || isPreviewLoading || isConfirmLoading) return;
    const trimmed = copilotInput.trim();
    if (!trimmed) return;

    setCopilotError('');
    setConfirmedProposal(null);
    setIsPreviewLoading(true);
    try {
      const res = await mensajesApi.copilotPreview({
        id_sucursal: idSucursal,
        instruction: trimmed,
      });
      setPendingProposal(res?.propuesta || null);
      setCopilotInput('');
    } catch (err) {
      setPendingProposal(null);
      setCopilotError(err?.message || 'No se pudo generar la vista previa del cambio.');
    } finally {
      setIsPreviewLoading(false);
    }
  };

  const handleCopilotConfirm = async () => {
    if (!pendingProposal?.id_propuesta || isConfirmLoading || !isSucursalActive) return;
    setCopilotError('');
    setIsConfirmLoading(true);
    try {
      const res = await mensajesApi.copilotConfirm(pendingProposal.id_propuesta);
      setConfirmedProposal(res?.propuesta || null);
      setPendingProposal(null);
    } catch (err) {
      if (
        err?.status === 410 ||
        err?.status === 409 ||
        err?.status === 404 ||
        err?.code === 'PROPOSAL_EXPIRED' ||
        err?.code === 'PROPOSAL_NOT_PENDING'
      ) {
        setPendingProposal(null);
      }
      setCopilotError(err?.message || 'No se pudo confirmar el cambio en inventario.');
    } finally {
      setIsConfirmLoading(false);
    }
  };

  const handleCopilotCancel = async () => {
    if (!pendingProposal?.id_propuesta || isConfirmLoading || !isSucursalActive) return;
    setCopilotError('');
    setIsConfirmLoading(true);
    try {
      await mensajesApi.copilotCancel(pendingProposal.id_propuesta);
      setPendingProposal(null);
    } catch (err) {
      if (
        err?.status === 410 ||
        err?.status === 409 ||
        err?.status === 404 ||
        err?.code === 'PROPOSAL_EXPIRED' ||
        err?.code === 'PROPOSAL_NOT_PENDING'
      ) {
        setPendingProposal(null);
      }
      setCopilotError(err?.message || 'No se pudo cancelar la propuesta.');
    } finally {
      setIsConfirmLoading(false);
    }
  };

  return (
    <Box>
      {/* HEADER DE VISTA */}
      <Flex justify="space-between" align="flex-start" wrap="wrap" gap={4} mb={5}>
        <Box>
          <Heading as="h1" size="lg" color="gray.900" fontWeight="700" mb={1}>
            Mensajes y Asistente Virtual AVI
          </Heading>
          <Text fontSize="sm" color="gray.500">
            Atiende pacientes en modo humano y gestiona tu inventario de {establishmentName} con confirmación explícita.
          </Text>
        </Box>

        <HStack gap={2}>
          <Button
            type="button"
            size="xs"
            variant="outline"
            borderColor="gray.200"
            color="gray.700"
            onClick={() => {
              setReloadTick((t) => t + 1);
              setThreadReloadTick((t) => t + 1);
            }}
            disabled={!idSucursal || !isSucursalActive}
          >
            <FiRefreshCw />
            Actualizar
          </Button>
          <HStack
            bg="brand.subtle"
            color="brand.solid"
            px={3.5}
            py={1.5}
            borderRadius="full"
            fontSize="xs"
            fontWeight="600"
            gap={2}
          >
            <Box w="7px" h="7px" borderRadius="full" bg="brand.solid" />
            <Text>{isSucursalActive ? 'AVI activo' : 'Sucursal cerrada'}</Text>
          </HStack>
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
              ? 'Tu cuenta aún no tiene una sucursal asociada.'
              : `La sucursal ${activeSucursal.nombre_sucursal} está cerrada; ábrela para atender mensajes y usar el Copiloto AVI.`}
          </Text>
        </Box>
      )}

      {listError && (
        <Box
          role="alert"
          bg="status.dangerBg"
          border="1px solid"
          borderColor="status.dangerBorder"
          borderRadius="xl"
          px={5}
          py={3}
          mb={4}
        >
          <Text fontSize="xs" color="status.dangerFg">
            {listError}
          </Text>
        </Box>
      )}

      {/* PANEL DE 3 COLUMNAS CON SCROLL ACOTADO */}
      <Grid
        templateColumns={{
          base: '1fr',
          lg: '270px 1fr 330px',
          xl: '290px 1fr 350px',
        }}
        gap={5}
        alignItems="stretch"
        h={{ base: 'auto', lg: 'calc(100vh - 205px)' }}
        minH={{ lg: '540px' }}
        maxH={{ lg: '760px' }}
      >
        {/* COLUMNA 1: MIS USUARIOS */}
        <Box
          bg="white"
          borderRadius="xl"
          border="1px solid"
          borderColor="gray.200"
          overflow="hidden"
          display="flex"
          flexDirection="column"
          minH="300px"
        >
          <Box p={4} borderBottom="1px solid" borderColor="gray.100" flexShrink={0}>
            <Flex justify="space-between" align="center" mb={3}>
              <Text fontWeight="700" fontSize="sm" color="brand.solid">
                Conversaciones
              </Text>
              <Badge
                bg="brand.subtle"
                color="brand.solid"
                borderRadius="md"
                px={2}
                py={0.5}
                fontSize="xs"
                fontWeight="700"
              >
                {filteredConversations.length}
              </Badge>
            </Flex>

            <InputGroup
              startElement={
                <Icon color="gray.400" boxSize="14px">
                  <FiSearch />
                </Icon>
              }
            >
              <Input
                aria-label="Buscar conversación por nombre, teléfono o mensaje"
                placeholder="Buscar sin tildes..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                size="sm"
                bg="app.canvas"
                borderColor="gray.200"
                borderRadius="lg"
                fontSize="xs"
              />
            </InputGroup>
          </Box>

          <VStack gap={0} align="stretch" flex="1" overflowY="auto">
            {isLoadingList ? (
              <Flex py={8} justify="center" align="center" gap={2}>
                <Spinner size="xs" color="brand.solid" />
                <Text fontSize="xs" color="gray.500">
                  Cargando...
                </Text>
              </Flex>
            ) : filteredConversations.length === 0 ? (
              <Box px={4} py={8} textAlign="center">
                <Text fontSize="xs" color="gray.500">
                  {conversations.length === 0
                    ? 'Aún no hay conversaciones registradas en esta sucursal.'
                    : 'No se encontraron conversaciones con ese filtro.'}
                </Text>
              </Box>
            ) : (
              filteredConversations.map((conv) => {
                const isSelected = activeConv?.id_conversacion === conv.id_conversacion;
                const isBot = conv.mode === 'bot';

                return (
                  <Box
                    as="button"
                    type="button"
                    w="100%"
                    textAlign="left"
                    key={conv.id_conversacion}
                    px={4}
                    py={3.5}
                    cursor="pointer"
                    bg={isSelected ? 'brand.subtle' : 'white'}
                    borderBottom="1px solid"
                    borderColor="gray.100"
                    _hover={{ bg: isSelected ? 'brand.subtle' : 'gray.50' }}
                    _focusVisible={{
                      outline: '2px solid',
                      outlineColor: 'brand.solid',
                      outlineOffset: '-2px',
                    }}
                    onClick={() => {
                      if (conv.id_conversacion !== activeConvId) {
                        setOperatorInput('');
                      }
                      setSelectedId(conv.id_conversacion);
                      setChatActionError('');
                    }}
                  >
                    <Flex justify="space-between" align="baseline" mb={1}>
                      <Text fontWeight="700" fontSize="xs" color="gray.900" lineClamp={1}>
                        {conv.patient_name}
                      </Text>
                      <Text fontSize="11px" color="gray.400" flexShrink={0}>
                        {formatShortTime(conv.last_message_at)}
                      </Text>
                    </Flex>

                    <Text fontSize="xs" color="gray.500" lineClamp={1} mb={2}>
                      {conv.last_message_preview || conv.patient_phone}
                    </Text>

                    <HStack
                      display="inline-flex"
                      gap={1.5}
                      px={2.5}
                      py={1}
                      borderRadius="md"
                      bg={isBot ? 'white' : 'status.successSubtle'}
                      border={isBot ? '1px solid' : 'none'}
                      borderColor={isBot ? 'brand.infoBorder' : undefined}
                      color={isBot ? 'brand.solid' : 'status.successFg'}
                      fontSize="11px"
                      fontWeight="600"
                    >
                      {isBot ? <FiCpu size={12} /> : <FiUserCheck size={12} />}
                      <Text>{isBot ? 'Atendido por Bot AVI' : 'Modo Operador'}</Text>
                    </HStack>
                  </Box>
                );
              })
            )}
          </VStack>
        </Box>

        {/* COLUMNA 2: CONVERSACIÓN CENTRAL + RESPUESTA OPERADOR HUMANO */}
        <Flex
          bg="white"
          borderRadius="xl"
          border="1px solid"
          borderColor="gray.200"
          direction="column"
          overflow="hidden"
          minH="420px"
        >
          {!activeConv ? (
            <Flex
              flex="1"
              direction="column"
              align="center"
              justify="center"
              px={6}
              py={12}
              textAlign="center"
              gap={2}
            >
              <Text fontWeight="700" fontSize="md" color="gray.800">
                No hay conversaciones activas
              </Text>
              <Text fontSize="sm" color="gray.500" maxW="340px" lineHeight="tall">
                Cuando tus pacientes escriban por WhatsApp a esta sucursal, sus conversaciones aparecerán aquí y podrás tomar el control humano en cualquier momento.
              </Text>
            </Flex>
          ) : (
            <>
              {/* Header Conversación */}
              <Box px={6} py={4} borderBottom="1px solid" borderColor="gray.100" flexShrink={0}>
                <Flex justify="space-between" align="flex-start" mb={3}>
                  <Box>
                    <Text fontWeight="700" fontSize="md" color="gray.900">
                      {activeConv.patient_name}
                    </Text>
                    <Text fontSize="xs" color="gray.500">
                      {activeConv.patient_phone} · {establishmentName}
                    </Text>
                  </Box>

                  <Badge
                    bg={isAutoBot ? 'brand.subtle' : 'status.successSubtle'}
                    color={isAutoBot ? 'brand.solid' : 'status.successFg'}
                    borderRadius="full"
                    px={2.5}
                    py={0.5}
                    fontSize="xs"
                    fontWeight="600"
                    textTransform="none"
                  >
                    {isAutoBot ? 'Bot automático' : 'Atención humana'}
                  </Badge>
                </Flex>

                <Flex justify="space-between" align="center" gap={3} wrap="wrap">
                  <Switch.Root
                    size="sm"
                    colorPalette="green"
                    gap={2.5}
                    checked={isAutoBot}
                    disabled={isUpdatingMode}
                    onCheckedChange={(e) => handleSetMode(e.checked ? 'bot' : 'operator')}
                  >
                    <Switch.HiddenInput />
                    <Switch.Label fontSize="xs" fontWeight="600" color="status.successFg">
                      Modo Automático Bot AVI: {isAutoBot ? 'Activado' : 'Desactivado'}
                    </Switch.Label>
                    <Switch.Control>
                      <Switch.Thumb />
                    </Switch.Control>
                  </Switch.Root>

                  {isAutoBot && (
                    <Button
                      type="button"
                      size="xs"
                      h="30px"
                      px={3}
                      variant="outline"
                      borderColor="brand.borderStrong"
                      color="brand.solid"
                      bg="white"
                      _hover={{ bg: 'brand.surface' }}
                      borderRadius="lg"
                      fontWeight="600"
                      disabled={isUpdatingMode}
                      onClick={() => handleSetMode('operator')}
                    >
                      Intervenir manualmente
                    </Button>
                  )}
                </Flex>
              </Box>

              {/* Hilo de Mensajes (scroll acotado) */}
              <Box flex="1" px={6} py={5} overflowY="auto" bg="app.chatBg">
                {isLoadingThread ? (
                  <Flex py={10} justify="center" align="center" gap={2}>
                    <Spinner size="sm" color="brand.solid" />
                    <Text fontSize="xs" color="gray.500">
                      Cargando mensajes...
                    </Text>
                  </Flex>
                ) : threadError ? (
                  <Box role="alert" bg="status.dangerBg" p={4} borderRadius="lg">
                    <Text fontSize="xs" color="status.dangerFg">
                      {threadError}
                    </Text>
                  </Box>
                ) : activeMessages.length === 0 ? (
                  <Text fontSize="xs" color="gray.500" textAlign="center" py={8}>
                    Aún no hay mensajes en esta conversación.
                  </Text>
                ) : (
                  <VStack gap={3.5} align="stretch">
                    {activeMessages.map((msg) => {
                      const isPatient = msg.sender_type === 'patient';
                      const isOperator = msg.sender_type === 'operator';
                      return (
                        <Flex
                          key={msg.id_mensaje}
                          justify={isPatient ? 'flex-start' : 'flex-end'}
                        >
                          <Box
                            bg={isPatient ? 'app.mutedBg' : isOperator ? 'status.successBg' : 'brand.infoBg'}
                            border="1px solid"
                            borderColor={
                              isPatient
                                ? 'app.subtleBorder'
                                : isOperator
                                  ? 'status.successBorder'
                                  : 'brand.infoBorder'
                            }
                            borderRadius="xl"
                            px={4}
                            py={3}
                            maxW="82%"
                          >
                            <Text
                              fontSize="11px"
                              fontWeight="700"
                              color={
                                isPatient
                                  ? 'gray.600'
                                  : isOperator
                                    ? 'status.successAccent'
                                    : 'brand.solid'
                              }
                              mb={1}
                            >
                              {isPatient
                                ? activeConv.patient_name
                                : isOperator
                                  ? 'Operador humano'
                                  : `AVI Bot · ${establishmentName}`}
                            </Text>
                            <Text fontSize="sm" color="gray.800" whiteSpace="pre-line" mb={1}>
                              {msg.body}
                            </Text>
                            <Text fontSize="11px" color="gray.400">
                              {formatShortTime(msg.created_at)}
                            </Text>
                          </Box>
                        </Flex>
                      );
                    })}
                  </VStack>
                )}
              </Box>

              {/* Caja de respuesta del operador humano */}
              <Box
                px={5}
                py={3.5}
                borderTop="1px solid"
                borderColor="gray.100"
                bg="white"
                flexShrink={0}
              >
                {chatActionError && (
                  <Text role="alert" fontSize="xs" color="status.dangerFg" mb={2}>
                    {chatActionError}
                  </Text>
                )}
                <Box as="form" onSubmit={handleSendOperatorReply}>
                  <HStack gap={2}>
                    <Input
                      aria-label="Responder al paciente como operador"
                      size="sm"
                      borderRadius="lg"
                      borderColor="gray.200"
                      placeholder={
                        isAutoBot
                          ? 'Escribe para responder y tomar control humano...'
                          : 'Escribe tu respuesta al paciente...'
                      }
                      value={operatorInput}
                      disabled={isSendingReply}
                      maxLength={1500}
                      onChange={(e) => setOperatorInput(e.target.value)}
                    />
                    <Button
                      type="submit"
                      size="sm"
                      bg="brand.solid"
                      color="white"
                      _hover={{ bg: 'brand.solidHover' }}
                      borderRadius="lg"
                      loading={isSendingReply}
                      disabled={isSendingReply || !operatorInput.trim()}
                    >
                      <FiSend />
                      Enviar
                    </Button>
                  </HStack>
                </Box>
                <Text fontSize="11px" color="gray.400" mt={1.5}>
                  {isAutoBot
                    ? 'Al enviar una respuesta, la conversación pasará automáticamente a modo Operador.'
                    : 'Modo Operador activo: el bot no responderá automáticamente.'}
                </Text>
              </Box>
            </>
          )}
        </Flex>

        {/* COLUMNA 3: MI COPILOTO AVI (Preview -> Confirm obligatorio, aislado de pacientes) */}
        <Flex
          bg="brand.surface"
          borderRadius="xl"
          border="1px solid"
          borderColor="brand.infoBorder"
          p={5}
          direction="column"
          justify="space-between"
          overflow="hidden"
          minH="420px"
        >
          <Box flex="1" overflowY="auto" pr={0.5}>
            <HStack gap={2} color="brand.solid" fontWeight="700" fontSize="md" mb={1}>
              <HiSparkles size={18} aria-hidden="true" />
              <Heading as="h2" fontSize="md" color="brand.solid">
                Mi Copiloto AVI
              </Heading>
            </HStack>
            <Text fontSize="xs" color="gray.600" mb={4}>
              Asistente interno hacia Stock · requiere confirmación explícita antes de guardar.
            </Text>

            <VStack gap={2} align="stretch" mb={4}>
              <Button
                type="button"
                justifyContent="flex-start"
                bg="white"
                color="brand.solid"
                border="1px solid"
                borderColor="brand.borderStrong"
                _hover={{ bg: 'brand.subtle' }}
                borderRadius="lg"
                size="sm"
                h="36px"
                px={3.5}
                fontSize="xs"
                fontWeight="600"
                onClick={() =>
                  setCopilotInput('Marcar Acetaminofén 500mg como agotado')
                }
              >
                Marcar producto como agotado
              </Button>

              <Button
                type="button"
                justifyContent="flex-start"
                bg="white"
                color="brand.solid"
                border="1px solid"
                borderColor="brand.borderStrong"
                _hover={{ bg: 'brand.subtle' }}
                borderRadius="lg"
                size="sm"
                h="36px"
                px={3.5}
                fontSize="xs"
                fontWeight="600"
                onClick={() =>
                  setCopilotInput('Cambiar precio de Acetaminofén 500mg a 2.75')
                }
              >
                Cambiar precio rápido
              </Button>

              <Button
                type="button"
                justifyContent="flex-start"
                bg="white"
                color="brand.solid"
                border="1px solid"
                borderColor="brand.borderStrong"
                _hover={{ bg: 'brand.subtle' }}
                borderRadius="lg"
                size="sm"
                h="36px"
                px={3.5}
                fontSize="xs"
                fontWeight="600"
                onClick={() =>
                  setCopilotInput('Actualizar stock de Acetaminofén 500mg a 20')
                }
              >
                Actualizar cantidad de stock
              </Button>
            </VStack>

            {copilotError && (
              <Box
                role="alert"
                bg="status.dangerBg"
                border="1px solid"
                borderColor="status.dangerBorder"
                borderRadius="xl"
                p={3.5}
                mb={3}
              >
                <HStack gap={1.5} color="status.dangerFg" fontWeight="700" fontSize="xs" mb={1}>
                  <FiAlertCircle size={14} />
                  <Text>No se pudo completar la acción del Copiloto</Text>
                </HStack>
                <Text fontSize="xs" color="status.dangerFgStrong">
                  {copilotError}
                </Text>
              </Box>
            )}

            {/* PASO 1 -> VISTA PREVIA PENDIENTE DE CONFIRMACIÓN */}
            {pendingProposal && (
              <Box
                bg="status.warningBg"
                border="1px solid"
                borderColor="status.warningBorderStrong"
                borderRadius="xl"
                p={4}
                mb={3}
              >
                <Flex justify="space-between" align="center" mb={2}>
                  <Badge
                    bg="status.warningSubtle"
                    color="status.warningFg"
                    borderRadius="full"
                    px={2.5}
                    py={0.5}
                    fontSize="11px"
                    fontWeight="700"
                    textTransform="none"
                  >
                    Vista Previa · Sin guardar aún
                  </Badge>
                </Flex>

                <Text fontSize="xs" fontWeight="700" color="gray.900" mb={1}>
                  {pendingProposal.nombre_comercial}
                  {pendingProposal.concentracion ? ` ${pendingProposal.concentracion}` : ''}
                </Text>
                <Text fontSize="11px" color="gray.600" mb={2.5}>
                  “{pendingProposal.instruction_text}”
                </Text>

                <VStack align="stretch" gap={1} bg="white" p={2.5} borderRadius="lg" mb={3} fontSize="xs">
                  <Flex justify="space-between">
                    <Text color="gray.500">Stock:</Text>
                    <Text fontWeight="700" color="gray.800">
                      {pendingProposal.before_stock} → {pendingProposal.after_stock}
                    </Text>
                  </Flex>
                  <Flex justify="space-between">
                    <Text color="gray.500">Precio:</Text>
                    <Text fontWeight="700" color="gray.800">
                      ${pendingProposal.before_price.toFixed(2)} → $
                      {pendingProposal.after_price.toFixed(2)}
                    </Text>
                  </Flex>
                </VStack>

                <HStack gap={2}>
                  <Button
                    type="button"
                    size="xs"
                    flex="1"
                    bg="status.successFg"
                    color="white"
                    _hover={{ bg: 'status.successSolidHover' }}
                    loading={isConfirmLoading}
                    disabled={isConfirmLoading || !isSucursalActive}
                    onClick={handleCopilotConfirm}
                  >
                    <FiCheck />
                    Confirmar cambio
                  </Button>
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    borderColor="gray.300"
                    color="gray.700"
                    bg="white"
                    disabled={isConfirmLoading || !isSucursalActive}
                    onClick={handleCopilotCancel}
                  >
                    <FiX />
                    Cancelar
                  </Button>
                </HStack>
              </Box>
            )}

            {/* PASO 2 -> CAMBIO CONFIRMADO EN INVENTARIO */}
            {confirmedProposal && (
              <Box
                bg="status.successBg"
                border="1px solid"
                borderColor="status.successBorder"
                borderRadius="xl"
                p={4}
                mb={3}
              >
                <HStack gap={1.5} color="status.successAccent" fontWeight="700" fontSize="xs" mb={2}>
                  <FiCheck size={14} strokeWidth={2.5} />
                  <Text>Cambio confirmado en inventario</Text>
                </HStack>

                <Text fontSize="xs" fontWeight="700" color="gray.900" mb={1}>
                  {confirmedProposal.nombre_comercial}
                  {confirmedProposal.concentracion ? ` ${confirmedProposal.concentracion}` : ''}
                </Text>

                <Text fontSize="xs" color="gray.700" mb={1}>
                  Stock: {confirmedProposal.before_stock} →{' '}
                  <Text as="span" fontWeight="700">
                    {confirmedProposal.after_stock}
                  </Text>
                </Text>
                <Text fontSize="xs" color="gray.700">
                  Precio: ${confirmedProposal.before_price.toFixed(2)} →{' '}
                  <Text as="span" fontWeight="700">
                    ${confirmedProposal.after_price.toFixed(2)}
                  </Text>
                </Text>
              </Box>
            )}
          </Box>

          {/* Input inferior del copiloto */}
          <Box mt={4} flexShrink={0}>
            <Box as="form" onSubmit={handleCopilotPreviewSubmit}>
              <InputGroup
                endElementProps={{ pointerEvents: 'auto' }}
                endElement={
                  <IconButton
                    type="submit"
                    aria-label="Generar vista previa de instrucción"
                    variant="ghost"
                    size="xs"
                    color="brand.solid"
                    loading={isPreviewLoading}
                    disabled={!idSucursal || !isSucursalActive || isPreviewLoading || !copilotInput.trim()}
                  >
                    <FiArrowUp size={16} />
                  </IconButton>
                }
              >
                <Input
                  aria-label="Instrucción interna para el Copiloto AVI"
                  bg="white"
                  placeholder="Ej. Cambiar precio de Acetaminofén a 2.75"
                  value={copilotInput}
                  disabled={!idSucursal || !isSucursalActive || isPreviewLoading}
                  maxLength={300}
                  onChange={(e) => setCopilotInput(e.target.value)}
                  borderColor="brand.borderStrong"
                  borderRadius="lg"
                  fontSize="xs"
                  h="40px"
                />
              </InputGroup>
            </Box>

            <Text fontSize="11px" color="gray.500" mt={2}>
              Solo genera vista previa; el stock nunca cambia sin tu confirmación.
            </Text>
          </Box>
        </Flex>
      </Grid>
    </Box>
  );
}

export const MessagesView = () => {
  const { farmacia, user, activeSucursal } = useAuth();
  return (
    <MessagesBranchPanel
      key={activeSucursal?.id_sucursal ?? 'none'}
      farmacia={farmacia}
      user={user}
      activeSucursal={activeSucursal}
    />
  );
};

export default MessagesView;
