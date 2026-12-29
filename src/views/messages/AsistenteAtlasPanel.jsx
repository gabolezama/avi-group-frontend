import { useEffect, useRef, useState } from 'react';
import { Link as RouterLink } from 'react-router';
import {
  Badge,
  Box,
  Button,
  Flex,
  HStack,
  IconButton,
  Input,
  InputGroup,
  Link,
  Spinner,
  Text,
  VStack,
} from '@chakra-ui/react';
import {
  FiAlertCircle,
  FiArrowLeft,
  FiArrowUp,
  FiBookOpen,
  FiMessageSquare,
  FiSquare,
} from 'react-icons/fi';
import { useI18n } from '../../i18n/i18nContext';
import { mensajesApi } from '../../services/api';

const PORTAL_ROUTES = new Set(['/main', '/stock', '/load-stock', '/messages', '/profile']);
const INLINE_MD_TOKEN_REGEX = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)\s]+\))/g;

function renderInlineMarkdown(line, keyPrefix) {
  const parts = String(line || '').split(INLINE_MD_TOKEN_REGEX);
  return parts.map((part, idx) => {
    const key = `${keyPrefix}-${idx}`;
    if (!part) return null;

    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <Text as="strong" key={key} fontWeight="700">
          {part.slice(2, -2)}
        </Text>
      );
    }

    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <Text
          as="span"
          key={key}
          fontWeight="600"
          bg="blackAlpha.50"
          px={1}
          py={0.25}
          borderRadius="sm"
        >
          {part.slice(1, -1)}
        </Text>
      );
    }

    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    if (linkMatch) {
      const [, label, href] = linkMatch;
      const basePath = href.split(/[?#]/)[0].replace(/\/+$/, '') || '/';
      if (PORTAL_ROUTES.has(basePath)) {
        return (
          <Link
            as={RouterLink}
            to={href}
            key={key}
            color="brand.solid"
            fontWeight="600"
            textDecoration="underline"
          >
            {label}
          </Link>
        );
      }
      return <Text as="span" key={key}>{label}</Text>;
    }

    return <Text as="span" key={key}>{part}</Text>;
  });
}

function FormattedMarkdown({ text }) {
  const blocks = String(text || '').split(/\n{2,}/);
  return (
    <VStack align="stretch" gap={2}>
      {blocks.map((block, bIdx) => {
        const lines = block.split('\n').filter((l) => l.trim().length > 0);
        if (lines.length === 0) return null;
        return (
          <VStack key={`b-${bIdx}`} align="stretch" gap={1}>
            {lines.map((rawLine, lIdx) => {
              const trimmed = rawLine.trim();
              const bulletMatch = trimmed.match(/^[-*]\s+(.+)$/);
              if (bulletMatch) {
                return (
                  <HStack key={`l-${bIdx}-${lIdx}`} align="flex-start" gap={1.5} pl={1}>
                    <Text as="span" color="brand.solid" fontWeight="700" lineHeight="1.5">
                      •
                    </Text>
                    <Text flex="1" lineHeight="1.5">
                      {renderInlineMarkdown(bulletMatch[1], `${bIdx}-${lIdx}`)}
                    </Text>
                  </HStack>
                );
              }
              return (
                <Text key={`l-${bIdx}-${lIdx}`} lineHeight="1.5">
                  {renderInlineMarkdown(trimmed, `${bIdx}-${lIdx}`)}
                </Text>
              );
            })}
          </VStack>
        );
      })}
    </VStack>
  );
}

function resolveUnavailableReason(motivo, t) {
  switch (motivo) {
    case 'sin-clave':
      return t('messages.assistantReasonNoKey');
    case 'clave-rechazada':
      return t('messages.assistantReasonKeyRejected');
    case 'sin-saldo':
      return t('messages.assistantReasonNoBalance');
    case 'cupo-agotado':
      return t('messages.assistantReasonQuotaExceeded');
    case 'deshabilitado':
      return t('messages.assistantReasonDisabled');
    default:
      return t('messages.assistantReasonUnavailable');
  }
}

export default function AsistenteAtlasPanel({ idSucursal, isSucursalActive }) {
  const { t, locale, resolveError } = useI18n();

  const [subView, setSubView] = useState('chat'); // 'chat' | 'atlas'

  // Estado sincronizado por locale (evita setState síncrono en useEffect según React 19)
  const [loadState, setLoadState] = useState({
    key: null,
    estado: null,
    estadoError: '',
    atlasDocs: [],
    atlasError: '',
  });
  const [selectedDocState, setSelectedDocState] = useState({
    locale: null,
    doc: null,
  });
  const [isLoadingDoc, setIsLoadingDoc] = useState(false);
  const [docError, setDocError] = useState('');

  // Chat SSE en modo solo lectura
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamStage, setStreamStage] = useState('');
  const [chatError, setChatError] = useState('');

  const abortRef = useRef(null);
  const docAbortRef = useRef(null);

  // Cargar estado (0 tokens) e índice del Atlas al montar o cambiar de idioma
  useEffect(() => {
    const controller = new AbortController();

    Promise.allSettled([
      mensajesApi.getAsistenteEstado({ signal: controller.signal }),
      mensajesApi.listAtlasDocumentos({ signal: controller.signal }),
    ]).then(([estResult, atlasResult]) => {
      if (controller.signal.aborted) return;

      const nextEstado =
        estResult.status === 'fulfilled' ? estResult.value?.estado || null : null;
      const nextEstadoError =
        estResult.status === 'rejected' && estResult.reason?.name !== 'AbortError'
          ? resolveError(estResult.reason, 'errors.api.INTERNAL_ERROR')
          : '';
      const nextAtlasDocs =
        atlasResult.status === 'fulfilled' && Array.isArray(atlasResult.value?.documentos)
          ? atlasResult.value.documentos
          : [];
      const nextAtlasError =
        atlasResult.status === 'rejected' && atlasResult.reason?.name !== 'AbortError'
          ? resolveError(atlasResult.reason, 'errors.api.INTERNAL_ERROR')
          : '';

      setLoadState({
        key: locale,
        estado: nextEstado,
        estadoError: nextEstadoError,
        atlasDocs: nextAtlasDocs,
        atlasError: nextAtlasError,
      });
    });

    return () => controller.abort();
  }, [locale, resolveError]);

  const isLoadingEstado = loadState.key !== locale;
  const isLoadingAtlas = loadState.key !== locale;
  const estado = loadState.key === locale ? loadState.estado : null;
  const estadoError = loadState.key === locale ? loadState.estadoError : '';
  const atlasDocs = loadState.key === locale ? loadState.atlasDocs : [];
  const atlasError = (loadState.key === locale ? loadState.atlasError : '') || docError;
  const selectedDoc = selectedDocState.locale === locale ? selectedDocState.doc : null;

  const updateEstado = (updater) => {
    setLoadState((prev) => ({
      ...prev,
      estado: updater(prev.estado),
    }));
  };

  useEffect(
    () => () => {
      abortRef.current?.abort();
      docAbortRef.current?.abort();
    },
    []
  );

  const handleOpenDoc = async (docId) => {
    docAbortRef.current?.abort();
    const controller = new AbortController();
    docAbortRef.current = controller;

    setIsLoadingDoc(true);
    setDocError('');
    try {
      const res = await mensajesApi.getAtlasDocumento(docId, { signal: controller.signal });
      if (!controller.signal.aborted) {
        setSelectedDocState({ locale, doc: res?.documento || null });
      }
    } catch (err) {
      if (err?.name !== 'AbortError') {
        setDocError(resolveError(err, 'errors.api.ATLAS_DOCUMENT_NOT_FOUND'));
      }
    } finally {
      if (!controller.signal.aborted) {
        setIsLoadingDoc(false);
      }
    }
  };

  const handleStopStream = () => {
    abortRef.current?.abort();
  };

  const handleSendQuestion = async (event) => {
    event.preventDefault();
    const pregunta = input.trim();
    if (!pregunta || isStreaming || !estado?.disponible) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const historial = messages.slice(-8).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    const assistantMsgId = `asst-${Date.now()}`;
    setInput('');
    setChatError('');
    setIsStreaming(true);
    setStreamStage(t('messages.assistantStatusThinking'));
    setMessages((prev) => [
      ...prev,
      { id: `usr-${Date.now()}`, role: 'user', content: pregunta },
      { id: assistantMsgId, role: 'assistant', content: '', fuentes: [] },
    ]);

    try {
      await mensajesApi.streamAsistenteChat(
        { pregunta, historial, id_sucursal: idSucursal },
        {
          signal: controller.signal,
          onEvent: ({ event: evtName, data }) => {
            if (evtName === 'meta' && data?.cuota) {
              updateEstado((prev) =>
                prev ? { ...prev, cuota: { ...prev.cuota, ...data.cuota } } : prev
              );
            } else if (evtName === 'status') {
              if (data?.etapa === 'consultando_atlas') {
                setStreamStage(t('messages.assistantStatusConsultingAtlas'));
              } else if (data?.etapa === 'consultando_datos') {
                setStreamStage(t('messages.assistantStatusConsultingData'));
              } else {
                setStreamStage(t('messages.assistantStatusThinking'));
              }
            } else if (evtName === 'delta' && typeof data?.texto === 'string') {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantMsgId ? { ...m, content: `${m.content}${data.texto}` } : m
                )
              );
            } else if (evtName === 'done') {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantMsgId
                    ? {
                        ...m,
                        content: data?.respuesta || m.content,
                        fuentes: Array.isArray(data?.fuentes) ? data.fuentes : [],
                      }
                    : m
                )
              );
              if (data?.cuota) {
                updateEstado((prev) =>
                  prev
                    ? {
                        ...prev,
                        cuota: { ...prev.cuota, ...data.cuota },
                        disponible: data.cuota.restantes > 0 ? prev.disponible : false,
                        motivo: data.cuota.restantes > 0 ? prev.motivo : 'cupo-agotado',
                      }
                    : prev
                );
              }
            } else if (evtName === 'error') {
              setChatError(data?.error || t('errors.api.ASSISTANT_CHAT_ERROR'));
            }
          },
        }
      );
    } catch (err) {
      if (err?.name === 'AbortError') {
        setMessages((prev) =>
          prev.filter((m) => !(m.id === assistantMsgId && !m.content.trim()))
        );
      } else {
        setChatError(resolveError(err, 'errors.api.ASSISTANT_CHAT_ERROR'));
        setMessages((prev) =>
          prev.filter((m) => !(m.id === assistantMsgId && !m.content.trim()))
        );
      }
    } finally {
      setIsStreaming(false);
      setStreamStage('');
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
    }
  };

  const canChat = Boolean(estado?.disponible && isSucursalActive);

  return (
    <Flex direction="column" flex="1" overflow="hidden">
      {/* Cabecera de estado + sub-navegación Chat / Guía Atlas */}
      <HStack justify="space-between" mb={2.5} gap={2} flexWrap="wrap">
        <Badge
          bg="brand.subtle"
          color="brand.solid"
          borderRadius="full"
          px={2.5}
          py={0.5}
          fontSize="10px"
          fontWeight="700"
          textTransform="none"
        >
          {t('messages.assistantReadOnlyBadge')}
        </Badge>

        <HStack gap={1}>
          <Button
            type="button"
            size="2xs"
            variant={subView === 'chat' ? 'solid' : 'outline'}
            bg={subView === 'chat' ? 'brand.solid' : 'white'}
            color={subView === 'chat' ? 'white' : 'brand.solid'}
            borderColor="brand.borderStrong"
            onClick={() => setSubView('chat')}
          >
            <FiMessageSquare size={12} />
            {t('messages.assistantTabChat')}
          </Button>
          <Button
            type="button"
            size="2xs"
            variant={subView === 'atlas' ? 'solid' : 'outline'}
            bg={subView === 'atlas' ? 'brand.solid' : 'white'}
            color={subView === 'atlas' ? 'white' : 'brand.solid'}
            borderColor="brand.borderStrong"
            onClick={() => setSubView('atlas')}
          >
            <FiBookOpen size={12} />
            {t('messages.assistantTabAtlas', { count: atlasDocs.length })}
          </Button>
        </HStack>
      </HStack>

      {/* Estado de disponibilidad y cuota (0 tokens) */}
      {isLoadingEstado ? (
        <HStack gap={2} mb={3} fontSize="xs" color="gray.500">
          <Spinner size="xs" />
          <Text>{t('messages.assistantLoadingStatus')}</Text>
        </HStack>
      ) : estadoError ? (
        <Box
          role="alert"
          bg="status.dangerBg"
          border="1px solid"
          borderColor="status.dangerBorder"
          borderRadius="lg"
          p={2.5}
          mb={3}
          fontSize="xs"
          color="status.dangerFgStrong"
        >
          {estadoError}
        </Box>
      ) : estado ? (
        <Box
          bg={estado.disponible ? 'white' : 'status.warningBg'}
          border="1px solid"
          borderColor={estado.disponible ? 'brand.borderStrong' : 'status.warningBorderStrong'}
          borderRadius="lg"
          p={2.5}
          mb={3}
          fontSize="11px"
        >
          {estado.disponible ? (
            <Flex justify="space-between" align="center" gap={2}>
              <Text color="gray.700" fontWeight="600">
                {t('messages.assistantQuotaLabel', {
                  remaining: estado.cuota?.restantes ?? 0,
                  limit: estado.cuota?.limite ?? 0,
                })}
              </Text>
              <Text color="gray.500" fontSize="10px">
                {estado.cuota?.zona_horaria}
              </Text>
            </Flex>
          ) : (
            <Text color="status.warningFg" fontWeight="600">
              {resolveUnavailableReason(estado.motivo, t)}
            </Text>
          )}
        </Box>
      ) : null}

      {/* SUBVISTA 1: GUÍA ATLAS (navegable incluso sin LLM_API_KEY) */}
      {subView === 'atlas' ? (
        <Box flex="1" overflowY="auto" pr={0.5}>
          {atlasError && (
            <Box
              role="alert"
              bg="status.dangerBg"
              border="1px solid"
              borderColor="status.dangerBorder"
              borderRadius="lg"
              p={2.5}
              mb={3}
              fontSize="xs"
              color="status.dangerFgStrong"
            >
              {atlasError}
            </Box>
          )}

          {isLoadingDoc ? (
            <Flex justify="center" py={6}>
              <Spinner size="sm" color="brand.solid" />
            </Flex>
          ) : selectedDoc ? (
            <Box bg="white" border="1px solid" borderColor="brand.borderStrong" borderRadius="xl" p={3.5}>
              <Button
                type="button"
                size="2xs"
                variant="ghost"
                color="brand.solid"
                mb={2}
                px={1}
                onClick={() => setSelectedDocState({ locale, doc: null })}
              >
                <FiArrowLeft size={12} />
                {t('messages.assistantBackToIndex')}
              </Button>
              <Text fontSize="sm" fontWeight="700" color="gray.900" mb={1}>
                {selectedDoc.nombre}
              </Text>
              <Badge bg="brand.subtle" color="brand.solid" fontSize="10px" mb={3} textTransform="none">
                {selectedDoc.capa}
              </Badge>
              <VStack align="stretch" gap={2.5}>
                {(selectedDoc.secciones || []).map((sec) => (
                  <Box key={sec.titulo}>
                    <Text fontSize="xs" fontWeight="700" color="brand.solid" mb={0.5}>
                      {sec.titulo}
                    </Text>
                    <Box fontSize="xs" color="gray.700">
                      <FormattedMarkdown text={sec.contenido} />
                    </Box>
                  </Box>
                ))}
              </VStack>
            </Box>
          ) : isLoadingAtlas ? (
            <Flex justify="center" py={6}>
              <Spinner size="sm" color="brand.solid" />
            </Flex>
          ) : (
            <VStack align="stretch" gap={2}>
              {atlasDocs.map((doc) => (
                <Box
                  key={doc.id}
                  as="button"
                  type="button"
                  textAlign="left"
                  bg="white"
                  border="1px solid"
                  borderColor="brand.borderStrong"
                  _hover={{ bg: 'brand.subtle' }}
                  borderRadius="lg"
                  p={2.5}
                  onClick={() => handleOpenDoc(doc.id)}
                >
                  <Flex justify="space-between" align="center" gap={2} mb={0.5}>
                    <Text fontSize="xs" fontWeight="700" color="gray.900">
                      {doc.nombre}
                    </Text>
                    <Badge fontSize="9px" bg="brand.subtle" color="brand.solid" textTransform="none">
                      {doc.capa}
                    </Badge>
                  </Flex>
                  <Text fontSize="11px" color="gray.600" lineClamp={2}>
                    {doc.resumen}
                  </Text>
                </Box>
              ))}
            </VStack>
          )}
        </Box>
      ) : (
        /* SUBVISTA 2: CHAT IA SOLO CONOCIMIENTO (SSE cancelable) */
        <>
          <Box flex="1" overflowY="auto" pr={0.5}>
            {messages.length === 0 ? (
              <VStack align="stretch" gap={2} mb={3}>
                <Text fontSize="xs" color="gray.600">
                  {t('messages.assistantEmptyHint')}
                </Text>
                {[
                  t('messages.assistantQuickHandoff'),
                  t('messages.assistantQuickOutOfStock'),
                  t('messages.assistantQuickCopilotRules'),
                  t('messages.assistantQuickSearchVisibility'),
                ].map((sample) => (
                  <Button
                    key={sample}
                    type="button"
                    justifyContent="flex-start"
                    textAlign="left"
                    whiteSpace="normal"
                    h="auto"
                    py={2}
                    px={3}
                    bg="white"
                    color="brand.solid"
                    border="1px solid"
                    borderColor="brand.borderStrong"
                    _hover={{ bg: 'brand.subtle' }}
                    borderRadius="lg"
                    fontSize="xs"
                    fontWeight="600"
                    disabled={!canChat}
                    onClick={() => setInput(sample)}
                  >
                    {sample}
                  </Button>
                ))}
              </VStack>
            ) : (
              <VStack align="stretch" gap={2.5} mb={3}>
                {messages.map((msg) => (
                  <Box
                    key={msg.id}
                    bg={msg.role === 'user' ? 'brand.solid' : 'white'}
                    color={msg.role === 'user' ? 'white' : 'gray.800'}
                    border={msg.role === 'user' ? 'none' : '1px solid'}
                    borderColor="brand.borderStrong"
                    borderRadius="xl"
                    p={3}
                    fontSize="xs"
                  >
                    {msg.role === 'assistant' ? (
                      msg.content ? (
                        <FormattedMarkdown text={msg.content} />
                      ) : (
                        <Text>{isStreaming ? '...' : ''}</Text>
                      )
                    ) : (
                      <Text whiteSpace="pre-wrap">{msg.content}</Text>
                    )}
                    {Array.isArray(msg.fuentes) && msg.fuentes.length > 0 && (
                      <HStack gap={1} mt={2} flexWrap="wrap">
                        {msg.fuentes.map((f) => (
                          <Badge
                            key={f.id}
                            as="button"
                            type="button"
                            bg="brand.subtle"
                            color="brand.solid"
                            fontSize="10px"
                            borderRadius="full"
                            px={2}
                            py={0.5}
                            textTransform="none"
                            cursor="pointer"
                            onClick={() => {
                              setSubView('atlas');
                              handleOpenDoc(f.id);
                            }}
                          >
                            {f.nombre}
                          </Badge>
                        ))}
                      </HStack>
                    )}
                  </Box>
                ))}
              </VStack>
            )}

            {isStreaming && streamStage && (
              <HStack gap={2} fontSize="11px" color="brand.solid" mb={2}>
                <Spinner size="xs" />
                <Text>{streamStage}</Text>
              </HStack>
            )}

            {chatError && (
              <Box
                role="alert"
                bg="status.dangerBg"
                border="1px solid"
                borderColor="status.dangerBorder"
                borderRadius="xl"
                p={3}
                mb={2}
              >
                <HStack gap={1.5} color="status.dangerFg" fontWeight="700" fontSize="xs" mb={0.5}>
                  <FiAlertCircle size={14} />
                  <Text>{t('messages.assistantErrorTitle')}</Text>
                </HStack>
                <Text fontSize="xs" color="status.dangerFgStrong">
                  {chatError}
                </Text>
              </Box>
            )}
          </Box>

          {/* Input inferior del chat IA */}
          <Box mt={3} flexShrink={0}>
            <Box as="form" onSubmit={handleSendQuestion}>
              <InputGroup
                endElementProps={{ pointerEvents: 'auto' }}
                endElement={
                  isStreaming ? (
                    <IconButton
                      type="button"
                      aria-label={t('messages.assistantStopAria')}
                      variant="ghost"
                      size="xs"
                      color="status.dangerFg"
                      onClick={handleStopStream}
                    >
                      <FiSquare size={14} />
                    </IconButton>
                  ) : (
                    <IconButton
                      type="submit"
                      aria-label={t('messages.assistantSendAria')}
                      variant="ghost"
                      size="xs"
                      color="brand.solid"
                      disabled={!canChat || input.trim().length < 3}
                    >
                      <FiArrowUp size={16} />
                    </IconButton>
                  )
                }
              >
                <Input
                  aria-label={t('messages.assistantInputAria')}
                  bg="white"
                  placeholder={t('messages.assistantInputPlaceholder')}
                  value={input}
                  disabled={!canChat || isStreaming}
                  maxLength={1200}
                  onChange={(e) => setInput(e.target.value)}
                  borderColor="brand.borderStrong"
                  borderRadius="lg"
                  fontSize="xs"
                  h="40px"
                />
              </InputGroup>
            </Box>
            <Text fontSize="11px" color="gray.500" mt={1.5}>
              {t('messages.assistantFooterNote')}
            </Text>
          </Box>
        </>
      )}
    </Flex>
  );
}
