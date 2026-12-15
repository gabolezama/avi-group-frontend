import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Flex,
  Grid,
  Heading,
  Text,
  Input,
  Button,
  HStack,
  VStack,
  Switch,
  Icon,
  Separator,
} from '@chakra-ui/react';
import { FiPlus, FiArrowUpRight } from 'react-icons/fi';
import { FaMapMarkerAlt } from 'react-icons/fa';

const INITIAL_SCHEDULE = [
  { day: 'Lunes', hours: '08:00 — 20:00', closed: false },
  { day: 'Martes', hours: '08:00 — 20:00', closed: false },
  { day: 'Miércoles', hours: '08:00 — 20:00', closed: false },
  { day: 'Jueves', hours: '08:00 — 20:00', closed: false },
  { day: 'Viernes', hours: '08:00 — 20:00', closed: false },
  { day: 'Sábado', hours: '09:00 — 18:00', closed: false },
  { day: 'Domingo', hours: 'Cerrado', closed: true },
];

export const ProfileView = () => {
  const navigate = useNavigate();

  const [storeType, setStoreType] = useState('pharmacy');
  const [name, setName] = useState('Farmacia Central');
  const [rif, setRif] = useState('J-12345678-9');
  const [phone, setPhone] = useState('+58 412 555 0123');
  const [email, setEmail] = useState('contacto@farmaciacentral.com');
  const [address, setAddress] = useState('Av. Principal, local 12, Caracas');
  const [is24Hours, setIs24Hours] = useState(false);
  const [schedule] = useState(INITIAL_SCHEDULE);

  const handleSubmit = (e) => {
    e.preventDefault();
    navigate('/main');
  };

  return (
    <Flex direction="column" minH="100vh" bg="#F8FAFC">
      {/* TOPBAR ONBOARDING */}
      <Flex
        h="60px"
        bg="white"
        borderBottom="1px solid"
        borderColor="gray.200"
        px={{ base: 4, md: 8 }}
        align="center"
        justify="space-between"
      >
        <HStack gap={2}>
          <Icon color="#1B75E8" boxSize={6}>
            <FiPlus strokeWidth={3.5} />
          </Icon>
          <Text fontSize="xl" fontWeight="800" color="gray.900" letterSpacing="tight">
            AVI
          </Text>
        </HStack>

        <Text fontSize="sm" color="gray.500" display={{ base: 'none', sm: 'block' }}>
          Asistente Virtual Integrado
        </Text>

        <Text fontSize="xs" color="gray.500">
          Registro del establecimiento ·{' '}
          <Text as="span" fontWeight="700" color="gray.800">
            01
          </Text>{' '}
          / 01
        </Text>
      </Flex>

      {/* CONTENEDOR PRINCIPAL */}
      <Box
        as="form"
        onSubmit={handleSubmit}
        flex="1"
        maxW="1280px"
        w="100%"
        mx="auto"
        px={{ base: 4, md: 8 }}
        py={7}
      >
        {/* HEADER DE VISTA */}
        <Flex
          justify="space-between"
          align={{ base: 'flex-start', md: 'center' }}
          wrap="wrap"
          gap={4}
          mb={6}
        >
          <Box>
            <Heading size="lg" color="gray.900" fontWeight="700" mb={1}>
              Tu establecimiento, conectado.
            </Heading>
            <Text fontSize="sm" color="gray.500">
              Activa tu espacio privado y deja que AVI te ayude a atender mejor.
            </Text>
          </Box>

          <HStack
            bg="#EBF4FF"
            color="#1B75E8"
            px={3.5}
            py={2}
            borderRadius="lg"
            gap={2}
            fontSize="xs"
            fontWeight="700"
          >
            <Text>01</Text>
            <Text fontWeight="600">Perfil del establecimiento</Text>
          </HStack>
        </Flex>

        {/* GRID PRINCIPAL (IZQUIERDA FORMULARIO / DERECHA MAPA + HORARIO) */}
        <Grid
          templateColumns={{ base: '1fr', lg: '1.35fr 0.9fr' }}
          gap={6}
          alignItems="start"
        >
          {/* INFORMACIÓN DE MI LOCAL */}
          <Box
            bg="white"
            borderRadius="xl"
            border="1px solid"
            borderColor="gray.200"
            p={6}
          >
            <Flex justify="space-between" align="baseline" mb={5} wrap="wrap" gap={2}>
              <Text fontWeight="700" fontSize="md" color="gray.900">
                Información de mi local
              </Text>
              <Text fontSize="xs" color="gray.400">
                Todos los campos son obligatorios
              </Text>
            </Flex>

            {/* Tipo de establecimiento */}
            <Box mb={5}>
              <Text fontSize="xs" fontWeight="600" color="gray.600" mb={2}>
                Tipo de establecimiento
              </Text>
              <Grid templateColumns={{ base: '1fr', sm: '1fr 1fr' }} gap={3}>
                <Flex
                  align="center"
                  justify="space-between"
                  px={4}
                  py={3}
                  borderRadius="lg"
                  cursor="pointer"
                  border="1.5px solid"
                  borderColor={storeType === 'pharmacy' ? '#1B75E8' : 'gray.200'}
                  bg={storeType === 'pharmacy' ? '#F3F8FF' : 'white'}
                  onClick={() => setStoreType('pharmacy')}
                >
                  <HStack gap={3}>
                    <Icon
                      color={storeType === 'pharmacy' ? '#1B75E8' : 'gray.400'}
                      boxSize={4}
                    >
                      <FiPlus strokeWidth={3} />
                    </Icon>
                    <Text
                      fontSize="sm"
                      fontWeight="600"
                      color={storeType === 'pharmacy' ? '#1B75E8' : 'gray.600'}
                    >
                      Farmacia
                    </Text>
                  </HStack>
                  <Box
                    w="10px"
                    h="10px"
                    borderRadius="full"
                    bg={storeType === 'pharmacy' ? '#1B75E8' : 'transparent'}
                    border={storeType === 'pharmacy' ? 'none' : '1.5px solid #CBD5E1'}
                  />
                </Flex>

                <Flex
                  align="center"
                  justify="space-between"
                  px={4}
                  py={3}
                  borderRadius="lg"
                  cursor="pointer"
                  border="1.5px solid"
                  borderColor={storeType === 'lab' ? '#1B75E8' : 'gray.200'}
                  bg={storeType === 'lab' ? '#F3F8FF' : 'white'}
                  onClick={() => setStoreType('lab')}
                >
                  <Text
                    fontSize="sm"
                    fontWeight="500"
                    color={storeType === 'lab' ? '#1B75E8' : 'gray.500'}
                  >
                    Laboratorio Clínico
                  </Text>
                  <Box
                    w="12px"
                    h="12px"
                    borderRadius="full"
                    bg={storeType === 'lab' ? '#1B75E8' : 'transparent'}
                    border={storeType === 'lab' ? 'none' : '1.5px solid #94A3B8'}
                  />
                </Flex>
              </Grid>
            </Box>

            {/* Campos 2 columnas */}
            <Grid templateColumns={{ base: '1fr', sm: '1fr 1fr' }} gap={4} mb={4}>
              <Box>
                <Text fontSize="xs" fontWeight="600" color="gray.600" mb={1.5}>
                  Nombre comercial
                </Text>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  borderColor="gray.200"
                  borderRadius="lg"
                  fontSize="sm"
                  required
                />
              </Box>

              <Box>
                <Text fontSize="xs" fontWeight="600" color="gray.600" mb={1.5}>
                  RIF / Identificación fiscal
                </Text>
                <Input
                  value={rif}
                  onChange={(e) => setRif(e.target.value)}
                  borderColor="gray.200"
                  borderRadius="lg"
                  fontSize="sm"
                  required
                />
              </Box>

              <Box>
                <Text fontSize="xs" fontWeight="600" color="gray.600" mb={1.5}>
                  WhatsApp / Teléfono
                </Text>
                <Input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  borderColor="gray.200"
                  borderRadius="lg"
                  fontSize="sm"
                  required
                />
              </Box>

              <Box>
                <Text fontSize="xs" fontWeight="600" color="gray.600" mb={1.5}>
                  Correo del establecimiento
                </Text>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  borderColor="gray.200"
                  borderRadius="lg"
                  fontSize="sm"
                  required
                />
              </Box>
            </Grid>

            {/* Dirección física */}
            <Box mb={5}>
              <Text fontSize="xs" fontWeight="600" color="gray.600" mb={1.5}>
                Dirección física
              </Text>
              <Input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                borderColor="gray.200"
                borderRadius="lg"
                fontSize="sm"
                required
              />
            </Box>

            <Separator mb={5} />

            {/* Banner privacidad */}
            <Box
              bg="#EFF6FF"
              borderRadius="xl"
              p={4}
            >
              <Text fontSize="xs" fontWeight="700" color="#1B75E8" mb={1}>
                Un portal que pertenece solo a tu local
              </Text>
              <Text fontSize="xs" color="gray.500" lineHeight="relaxed">
                Tu inventario y tus conversaciones son privados.
                <br />
                Aquí no se muestran otros establecimientos ni directorios públicos.
              </Text>
            </Box>
          </Box>

          {/* UBICACIÓN + HORARIO SEMANAL */}
          <Box
            bg="white"
            borderRadius="xl"
            border="1px solid"
            borderColor="gray.200"
            p={6}
          >
            <Flex justify="space-between" align="center" mb={4}>
              <Text fontWeight="700" fontSize="md" color="gray.900">
                Ubicación de mi local
              </Text>
              <Text fontSize="xs" fontWeight="600" color="#1B75E8">
                Un único pin privado
              </Text>
            </Flex>

            {/* Mapa esquemático */}
            <Box
              position="relative"
              h="150px"
              bg="#F1F5F9"
              borderRadius="xl"
              border="1px solid"
              borderColor="gray.200"
              overflow="hidden"
              mb={2.5}
            >
              {/* Bloques de calles decorativos */}
              <Box position="absolute" top="26px" left="12px" w="95px" h="28px" bg="white" borderRadius="sm" />
              <Box position="absolute" top="26px" left="122px" w="110px" h="28px" bg="white" borderRadius="sm" />
              <Box position="absolute" top="26px" right="12px" w="95px" h="28px" bg="white" borderRadius="sm" />
              <Box position="absolute" top="68px" left="12px" w="95px" h="36px" bg="white" borderRadius="sm" />
              <Box position="absolute" top="68px" left="195px" w="85px" h="36px" bg="#DCFCE7" borderRadius="sm" />
              <Box position="absolute" top="68px" right="12px" w="95px" h="36px" bg="white" borderRadius="sm" />

              {/* Pin central */}
              <Flex
                position="absolute"
                inset={0}
                align="center"
                justify="center"
                pointerEvents="none"
              >
                <Icon color="#1B75E8" boxSize={7}>
                  <FaMapMarkerAlt />
                </Icon>
              </Flex>

              <Text
                position="absolute"
                bottom={2}
                left={3}
                fontSize="10px"
                color="gray.400"
              >
                Mapbox · vista privada
              </Text>
            </Box>

            {/* Coordenadas y ajustar ubicación */}
            <Flex justify="space-between" align="center" mb={5}>
              <Text fontSize="xs" color="gray.400">
                10.4806, -66.9036
              </Text>
              <Button
                type="button"
                variant="plain"
                p={0}
                h="auto"
                fontSize="xs"
                fontWeight="600"
                color="#1B75E8"
              >
                Ajustar ubicación <FiArrowUpRight />
              </Button>
            </Flex>

            {/* Horario semanal */}
            <Flex justify="space-between" align="center" mb={3}>
              <Text fontWeight="700" fontSize="sm" color="gray.900">
                Horario semanal
              </Text>

              <HStack gap={2}>
                <Text fontSize="xs" color="gray.400">
                  24 Horas / De Turno
                </Text>
                <Switch.Root
                  size="sm"
                  checked={is24Hours}
                  onCheckedChange={(e) => setIs24Hours(e.checked)}
                >
                  <Switch.HiddenInput />
                  <Switch.Control>
                    <Switch.Thumb />
                  </Switch.Control>
                </Switch.Root>
              </HStack>
            </Flex>

            <VStack gap={2} align="stretch">
              {schedule.map((item) => (
                <Flex
                  key={item.day}
                  justify="space-between"
                  align="center"
                  fontSize="xs"
                >
                  <Text color="gray.600" fontWeight="500">
                    {item.day}
                  </Text>
                  <Text
                    color={item.closed ? 'gray.400' : 'gray.800'}
                    fontWeight={item.closed ? '400' : '600'}
                  >
                    {is24Hours ? '00:00 — 23:59' : item.hours}
                  </Text>
                </Flex>
              ))}
            </VStack>
          </Box>
        </Grid>

        {/* FOOTER DE ACCIÓN */}
        <Flex
          justify="space-between"
          align="center"
          wrap="wrap"
          gap={4}
          mt={6}
        >
          <Text fontSize="xs" color="gray.400">
            Podrás modificar estos datos desde Perfil y Horarios.
          </Text>

          <Button
            type="submit"
            bg="#1B75E8"
            color="white"
            _hover={{ bg: '#1560C4' }}
            px={6}
            h="44px"
            borderRadius="lg"
            fontWeight="600"
            fontSize="sm"
          >
            Guardar y Activar Mi Local
          </Button>
        </Flex>
      </Box>
    </Flex>
  );
};

export default ProfileView;