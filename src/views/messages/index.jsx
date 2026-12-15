import React, { useState } from 'react';
import {
  Box,
  Flex,
  Grid,
  Heading,
  Text,
  Input,
  InputGroup,
  Button,
  HStack,
  VStack,
  Switch,
  IconButton,
  Badge,
} from '@chakra-ui/react';
import {
  FiSearch,
  FiMoreHorizontal,
  FiArrowUpRight,
  FiArrowUp,
  FiCheck,
  FiCpu,
  FiUserCheck,
} from 'react-icons/fi';
import { HiSparkles } from 'react-icons/hi2';

const INITIAL_CONVERSATIONS = [
  {
    id: 'maria',
    name: 'María González',
    time: '10:42',
    preview: '¿Tienen acetaminofén 500mg?',
    mode: 'bot',
    messages: [
      {
        id: 'm1',
        sender: 'user',
        author: 'María',
        time: '10:42',
        text: 'Hola, ¿tienen acetaminofén de 500mg?',
      },
      {
        id: 'm2',
        sender: 'bot',
        author: 'AVI Bot - Farmacia Central',
        time: '10:42',
        intro: '¡Hola, María! Sí, lo tenemos disponible en nuestro establecimiento.',
        product: {
          name: 'Acetaminofén 500mg',
          meta: 'Caja x 10 tabletas · Paracetamol',
          price: '$2.50',
          status: 'Disponible',
          stamp: 'En mi stock · 10:42',
        },
        outro:
          'Nos encuentras en Av. Principal, local 12.\nHoy atendemos de 08:00 a 20:00.',
        footer: 'Solo stock de Farmacia Central. · 10:42',
      },
    ],
  },
  {
    id: 'carlos',
    name: 'Carlos Mendoza',
    time: '10:31',
    preview: 'Gracias, pasaré esta tarde.',
    mode: 'human',
    messages: [
      {
        id: 'c1',
        sender: 'user',
        author: 'Carlos',
        time: '10:31',
        text: 'Gracias, pasaré esta tarde.',
      },
    ],
  },
  {
    id: 'ana',
    name: 'Ana Rodríguez',
    time: '10:18',
    preview: '¿Cuál es su horario de hoy?',
    mode: 'bot',
    messages: [
      {
        id: 'a1',
        sender: 'user',
        author: 'Ana',
        time: '10:18',
        text: '¿Cuál es su horario de hoy?',
      },
    ],
  },
  {
    id: 'jose',
    name: 'José Pérez',
    time: '09:56',
    preview: 'Necesito consultar una receta.',
    mode: 'human',
    messages: [
      {
        id: 'j1',
        sender: 'user',
        author: 'José',
        time: '09:56',
        text: 'Necesito consultar una receta.',
      },
    ],
  },
  {
    id: 'lucia',
    name: 'Lucía Torres',
    time: '09:40',
    preview: '¿Hay loratadina disponible?',
    mode: 'bot',
    messages: [
      {
        id: 'l1',
        sender: 'user',
        author: 'Lucía',
        time: '09:40',
        text: '¿Hay loratadina disponible?',
      },
    ],
  },
];

export const MessagesView = () => {
  const [conversations, setConversations] = useState(INITIAL_CONVERSATIONS);
  const [selectedId, setSelectedId] = useState('maria');
  const [searchQuery, setSearchQuery] = useState('');
  const [copilotInput, setCopilotInput] = useState('');
  const [copilotAction, setCopilotAction] = useState({
    instruction: 'Marcar Acetaminofén 500mg como agotado',
    productName: 'Acetaminofén 500mg',
    badgeLabel: 'Agotado',
    undone: false,
  });

  const activeConv =
    conversations.find((c) => c.id === selectedId) || conversations[0];

  const isAutoBot = activeConv.mode === 'bot';

  const handleToggleAutoBot = (checked) => {
    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConv.id ? { ...c, mode: checked ? 'bot' : 'human' } : c
      )
    );
  };

  const handleManualIntervene = () => {
    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConv.id ? { ...c, mode: 'human' } : c
      )
    );
  };

  const handleCopilotSubmit = (e) => {
    e.preventDefault();
    const trimmed = copilotInput.trim();
    if (!trimmed) return;

    const mentionsOut = trimmed.toLowerCase().includes('agotado');
    setCopilotAction({
      instruction: trimmed,
      productName: 'Acetaminofén 500mg',
      badgeLabel: mentionsOut ? 'Agotado' : 'Disponible',
      undone: false,
    });
    setCopilotInput('');
  };

  const filteredConversations = conversations.filter((c) =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <Box>
      {/* HEADER DE VISTA */}
      <Flex
        justify="space-between"
        align="flex-start"
        wrap="wrap"
        gap={4}
        mb={6}
      >
        <Box>
          <Heading size="lg" color="gray.900" fontWeight="700" mb={1}>
            Mensajes y Asistente Virtual AVI
          </Heading>
          <Text fontSize="sm" color="gray.500">
            Atiende a tus pacientes y gestiona tu local desde un espacio privado.
          </Text>
        </Box>

        <HStack
          bg="#EBF4FF"
          color="#1B75E8"
          px={3.5}
          py={1.5}
          borderRadius="full"
          fontSize="xs"
          fontWeight="600"
          gap={2}
        >
          <Box w="7px" h="7px" borderRadius="full" bg="#1B75E8" />
          <Text>AVI conectado</Text>
        </HStack>
      </Flex>

      {/* PANEL DE 3 COLUMNAS */}
      <Grid
        templateColumns={{
          base: '1fr',
          lg: '270px 1fr 310px',
          xl: '290px 1fr 340px',
        }}
        gap={5}
        alignItems="stretch"
        minH="660px"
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
        >
          <Box p={4} borderBottom="1px solid" borderColor="gray.100">
            <Flex justify="space-between" align="center" mb={3}>
              <Text fontWeight="700" fontSize="sm" color="#1B75E8">
                Mis usuarios
              </Text>
              <Badge
                bg="#EBF4FF"
                color="#1B75E8"
                borderRadius="md"
                px={2}
                py={0.5}
                fontSize="xs"
                fontWeight="700"
              >
                {filteredConversations.length}
              </Badge>
            </Flex>

            <InputGroup startElement={<FiSearch color="#9CA3AF" size={14} />}>
              <Input
                placeholder="Buscar conversación"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                size="sm"
                bg="#F8FAFC"
                borderColor="gray.200"
                borderRadius="lg"
                fontSize="xs"
              />
            </InputGroup>
          </Box>

          <VStack gap={0} align="stretch" flex="1" overflowY="auto">
            {filteredConversations.map((conv) => {
              const isSelected = conv.id === activeConv.id;
              const isBot = conv.mode === 'bot';

              return (
                <Box
                  key={conv.id}
                  px={4}
                  py={3.5}
                  cursor="pointer"
                  bg={isSelected ? '#EBF4FF' : 'white'}
                  borderBottom="1px solid"
                  borderColor="gray.100"
                  _hover={{ bg: isSelected ? '#EBF4FF' : 'gray.50' }}
                  onClick={() => setSelectedId(conv.id)}
                >
                  <Flex justify="space-between" align="baseline" mb={1}>
                    <Text fontWeight="700" fontSize="xs" color="gray.900">
                      {conv.name}
                    </Text>
                    <Text fontSize="11px" color="gray.400">
                      {conv.time}
                    </Text>
                  </Flex>

                  <Text
                    fontSize="xs"
                    color="gray.500"
                    lineClamp={1}
                    mb={2}
                  >
                    {conv.preview}
                  </Text>

                  <HStack
                    display="inline-flex"
                    gap={1.5}
                    px={2.5}
                    py={1}
                    borderRadius="md"
                    bg={isBot ? 'white' : '#DCFCE7'}
                    border={isBot ? '1px solid #DBEAFE' : 'none'}
                    color={isBot ? '#1B75E8' : '#15803D'}
                    fontSize="11px"
                    fontWeight="600"
                  >
                    {isBot ? <FiCpu size={12} /> : <FiUserCheck size={12} />}
                    <Text>
                      {isBot ? 'Atendido por Bot AVI' : 'Atención Humana'}
                    </Text>
                  </HStack>
                </Box>
              );
            })}
          </VStack>
        </Box>

        {/* COLUMNA 2: CONVERSACIÓN CENTRAL */}
        <Flex
          bg="white"
          borderRadius="xl"
          border="1px solid"
          borderColor="gray.200"
          direction="column"
          justify="space-between"
          overflow="hidden"
        >
          {/* Header Conversación */}
          <Box px={6} py={4} borderBottom="1px solid" borderColor="gray.100">
            <Flex justify="space-between" align="flex-start" mb={3}>
              <Box>
                <Text fontWeight="700" fontSize="md" color="gray.900">
                  {activeConv.name}
                </Text>
                <Text fontSize="xs" color="gray.400">
                  Conversación con Farmacia Central
                </Text>
              </Box>

              <IconButton
                aria-label="Opciones de conversación"
                variant="ghost"
                size="sm"
                color="gray.500"
              >
                <FiMoreHorizontal />
              </IconButton>
            </Flex>

            <Flex justify="space-between" align="center">
              <Text fontSize="xs" fontWeight="600" color="#15803D">
                Modo Automático Bot AVI:{' '}
                {isAutoBot ? 'Activado' : 'Desactivado'}
              </Text>

              <Switch.Root
                size="sm"
                colorPalette="green"
                checked={isAutoBot}
                onCheckedChange={(e) => handleToggleAutoBot(e.checked)}
              >
                <Switch.HiddenInput />
                <Switch.Control>
                  <Switch.Thumb />
                </Switch.Control>
              </Switch.Root>
            </Flex>

            <Button
              mt={3}
              size="xs"
              h="32px"
              px={3.5}
              variant="outline"
              borderColor="#BFDBFE"
              color="#1B75E8"
              bg="white"
              _hover={{ bg: '#F3F8FF' }}
              borderRadius="lg"
              fontWeight="600"
              onClick={handleManualIntervene}
            >
              Intervenir manualmente
            </Button>
          </Box>

          {/* Mensajes */}
          <Box flex="1" px={6} py={5} overflowY="auto" bg="white">
            <Text
              textAlign="center"
              fontSize="11px"
              fontWeight="600"
              color="gray.400"
              letterSpacing="wider"
              mb={4}
            >
              HOY · {activeConv.time}
            </Text>

            <VStack gap={4} align="stretch">
              {activeConv.messages.map((msg) =>
                msg.sender === 'user' ? (
                  <Box
                    key={msg.id}
                    bg="#F1F5F9"
                    borderRadius="xl"
                    px={4}
                    py={3}
                    maxW="340px"
                  >
                    <Text fontSize="sm" color="gray.800" mb={1}>
                      {msg.text}
                    </Text>
                    <Text fontSize="11px" color="gray.400">
                      {msg.author} · {msg.time}
                    </Text>
                  </Box>
                ) : (
                  <Box
                    key={msg.id}
                    bg="#EFF6FF"
                    border="1px solid"
                    borderColor="#DBEAFE"
                    borderRadius="xl"
                    p={4}
                    maxW="440px"
                  >
                    <HStack
                      gap={1.5}
                      fontSize="xs"
                      fontWeight="700"
                      color="#1B75E8"
                      mb={2}
                    >
                      <HiSparkles size={13} />
                      <Text>{msg.author}</Text>
                    </HStack>

                    <Text
                      fontSize="xs"
                      color="gray.700"
                      lineHeight="relaxed"
                      mb={3}
                    >
                      {msg.intro}
                    </Text>

                    {msg.product && (
                      <Box
                        bg="white"
                        border="1px solid"
                        borderColor="#BFDBFE"
                        borderRadius="lg"
                        p={3.5}
                        mb={3}
                      >
                        <Flex justify="space-between" align="baseline" mb={1}>
                          <Text fontWeight="700" fontSize="sm" color="gray.900">
                            {msg.product.name}
                          </Text>
                          <Text fontWeight="700" fontSize="sm" color="#1B75E8">
                            {msg.product.price}
                          </Text>
                        </Flex>

                        <Text fontSize="xs" color="gray.400" mb={2.5}>
                          {msg.product.meta}
                        </Text>

                        <Flex justify="space-between" align="center">
                          <HStack
                            bg="#DCFCE7"
                            color="#15803D"
                            px={2.5}
                            py={0.5}
                            borderRadius="full"
                            fontSize="11px"
                            fontWeight="600"
                            gap={1.5}
                          >
                            <Box
                              w="6px"
                              h="6px"
                              borderRadius="full"
                              bg="#16A34A"
                            />
                            <Text>{msg.product.status}</Text>
                          </HStack>

                          <Text fontSize="11px" color="gray.400">
                            {msg.product.stamp}
                          </Text>
                        </Flex>
                      </Box>
                    )}

                    <Text
                      fontSize="xs"
                      color="gray.700"
                      whiteSpace="pre-line"
                      lineHeight="relaxed"
                      mb={2}
                    >
                      {msg.outro}
                    </Text>

                    <Text fontSize="11px" color="gray.400">
                      {msg.footer}
                    </Text>
                  </Box>
                )
              )}
            </VStack>
          </Box>

          {/* Barra inferior de estado */}
          <Flex
            justify="space-between"
            align="center"
            px={6}
            py={3.5}
            borderTop="1px solid"
            borderColor="gray.100"
            fontSize="xs"
            color="gray.400"
          >
            <Text>
              {isAutoBot
                ? 'AVI está atendiendo esta conversación'
                : 'Estás atendiendo esta conversación manualmente'}
            </Text>
            <FiArrowUpRight size={15} />
          </Flex>
        </Flex>

        {/* COLUMNA 3: MI COPILOTO AVI */}
        <Flex
          bg="#F3F8FF"
          borderRadius="xl"
          border="1px solid"
          borderColor="#DBEAFE"
          p={5}
          direction="column"
          justify="space-between"
        >
          <Box>
            <HStack gap={2} color="#1B75E8" fontWeight="700" fontSize="md" mb={1}>
              <HiSparkles size={18} />
              <Text>Mi Copiloto AVI</Text>
            </HStack>
            <Text fontSize="xs" color="gray.500" mb={4}>
              Asistente interno · solo para tu equipo
            </Text>

            <VStack gap={2.5} align="stretch" mb={5}>
              <Button
                justifyContent="flex-start"
                bg="white"
                color="#1B75E8"
                border="1px solid"
                borderColor="#BFDBFE"
                _hover={{ bg: '#EBF4FF' }}
                borderRadius="lg"
                size="sm"
                h="38px"
                px={4}
                fontSize="xs"
                fontWeight="600"
                onClick={() =>
                  setCopilotInput('Marcar Acetaminofén 500mg como agotado')
                }
              >
                Actualizar stock por texto
              </Button>

              <Button
                justifyContent="flex-start"
                bg="white"
                color="#1B75E8"
                border="1px solid"
                borderColor="#BFDBFE"
                _hover={{ bg: '#EBF4FF' }}
                borderRadius="lg"
                size="sm"
                h="38px"
                px={4}
                fontSize="xs"
                fontWeight="600"
                onClick={() =>
                  setCopilotInput('Cambiar precio de Acetaminofén 500mg a 2.75')
                }
              >
                Cambiar precio rápido
              </Button>

              <Button
                justifyContent="flex-start"
                bg="white"
                color="#1B75E8"
                border="1px solid"
                borderColor="#BFDBFE"
                _hover={{ bg: '#EBF4FF' }}
                borderRadius="lg"
                size="sm"
                h="38px"
                px={4}
                fontSize="xs"
                fontWeight="600"
              >
                Configurar respuestas de mi local
              </Button>
            </VStack>

            <Text
              textAlign="center"
              fontSize="11px"
              fontWeight="600"
              color="gray.400"
              letterSpacing="wider"
              mb={3}
            >
              HOY · 10:45
            </Text>

            {/* Mensaje del usuario al copiloto */}
            <Box
              bg="white"
              borderRadius="xl"
              p={3.5}
              mb={3}
              shadow="2xs"
            >
              <Text fontSize="11px" fontWeight="700" color="gray.400" mb={1}>
                Tú
              </Text>
              <Text fontSize="xs" color="gray.800" fontWeight="500">
                {copilotAction.instruction}
              </Text>
            </Box>

            {/* Confirmación de stock */}
            <Box
              bg="#ECFDF5"
              border="1px solid"
              borderColor="#A7F3D0"
              borderRadius="xl"
              p={4}
            >
              <HStack gap={1.5} color="#059669" fontWeight="700" fontSize="xs" mb={2}>
                <FiCheck size={14} strokeWidth={2.5} />
                <Text>Stock actualizado</Text>
              </HStack>

              <Text fontSize="xs" fontWeight="700" color="gray.900" mb={1.5}>
                {copilotAction.productName}
              </Text>

              <Badge
                bg="#E5E7EB"
                color="gray.700"
                borderRadius="md"
                px={2}
                py={0.5}
                fontSize="11px"
                fontWeight="600"
                mb={2.5}
              >
                {copilotAction.undone ? 'Disponible' : copilotAction.badgeLabel}
              </Badge>

              <Text fontSize="xs" color="gray.600" lineHeight="relaxed" mb={2.5}>
                Actualizado en Farmacia Central.
                <br />
                AVI Bot ya usará este nuevo estado.
              </Text>

              <Button
                variant="plain"
                p={0}
                h="auto"
                fontSize="xs"
                fontWeight="700"
                color="#059669"
                onClick={() =>
                  setCopilotAction((prev) => ({ ...prev, undone: !prev.undone }))
                }
              >
                {copilotAction.undone ? 'Reaplicar cambio' : 'Deshacer cambio'}
              </Button>
            </Box>
          </Box>

          {/* Input inferior del copiloto */}
          <Box mt={4}>
            <Box as="form" onSubmit={handleCopilotSubmit}>
              <InputGroup
                endElement={
                  <IconButton
                    type="submit"
                    aria-label="Enviar instrucción"
                    variant="ghost"
                    size="xs"
                    color="#1B75E8"
                  >
                    <FiArrowUp size={16} />
                  </IconButton>
                }
              >
                <Input
                  bg="white"
                  placeholder="Escribe una instrucción..."
                  value={copilotInput}
                  onChange={(e) => setCopilotInput(e.target.value)}
                  borderColor="#BFDBFE"
                  borderRadius="lg"
                  fontSize="xs"
                  h="40px"
                />
              </InputGroup>
            </Box>

            <Text fontSize="11px" color="gray.400" mt={2}>
              Tus instrucciones no se envían al paciente.
            </Text>
          </Box>
        </Flex>
      </Grid>
    </Box>
  );
};

export default MessagesView;