import { useState } from 'react';
import {
  Badge,
  Box,
  Button,
  Field,
  Flex,
  Grid,
  Heading,
  HStack,
  Icon,
  Input,
  Separator,
  Switch,
  Text,
  VStack,
} from '@chakra-ui/react';
import { FiArrowUpRight, FiCheckCircle, FiLock, FiPlus } from 'react-icons/fi';
import { FaMapMarkerAlt } from 'react-icons/fa';
import { useAuth } from '../../context/authContext';
import { useI18n } from '../../i18n/i18nContext';
import { farmaciaApi } from '../../services/api';

const WEEKLY_PREVIEW = [
  { dayKey: 'common.days.monday', hours: '08:00 — 20:00', closed: false },
  { dayKey: 'common.days.tuesday', hours: '08:00 — 20:00', closed: false },
  { dayKey: 'common.days.wednesday', hours: '08:00 — 20:00', closed: false },
  { dayKey: 'common.days.thursday', hours: '08:00 — 20:00', closed: false },
  { dayKey: 'common.days.friday', hours: '08:00 — 20:00', closed: false },
  { dayKey: 'common.days.saturday', hours: '09:00 — 18:00', closed: false },
  { dayKey: 'common.days.sunday', hours: null, closed: true },
];

function ProfileForm({ farmacia, activeSucursal, refreshProfile }) {
  const { t, resolveError } = useI18n();
  const [name, setName] = useState(farmacia?.nombre || '');
  const [phone, setPhone] = useState(farmacia?.telefono || '');
  const [branchName, setBranchName] = useState(activeSucursal?.nombre_sucursal || '');
  const [branchPhone, setBranchPhone] = useState(activeSucursal?.telefono_sucursal || '');
  const [address, setAddress] = useState(activeSucursal?.direccion || '');
  const initialIs24Hours = /24\s*h/i.test(activeSucursal?.horario_atencion || '');
  const [horarioAtencion, setHorarioAtencion] = useState(
    initialIs24Hours ? '08:00-20:00' : activeSucursal?.horario_atencion || '08:00-20:00'
  );
  const [is24Hours, setIs24Hours] = useState(initialIs24Hours);
  const [latitud, setLatitud] = useState(
    activeSucursal?.latitud !== undefined ? String(activeSucursal.latitud) : '8.2971'
  );
  const [longitud, setLongitud] = useState(
    activeSucursal?.longitud !== undefined ? String(activeSucursal.longitud) : '-62.7254'
  );
  const [isEditingLocation, setIsEditingLocation] = useState(false);

  const [isSaving, setIsSaving] = useState(false);
  const [statusBanner, setStatusBanner] = useState(null); // { type: 'success' | 'error', text }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSaving || !farmacia) return;
    setStatusBanner(null);

    const cleanName = name.trim();
    const cleanPhone = phone.trim();

    if (!cleanName || cleanName.length > 150) {
      setStatusBanner({
        type: 'error',
        text: t('errors.validation.businessNameMaxLength'),
      });
      return;
    }

    if (cleanPhone.length > 50) {
      setStatusBanner({
        type: 'error',
        text: t('errors.validation.phoneMaxLength'),
      });
      return;
    }

    let branchPayload = null;
    if (activeSucursal) {
      const cleanBranchName = branchName.trim();
      const cleanAddress = address.trim();
      const cleanBranchPhone = branchPhone.trim();
      const cleanHorario = is24Hours ? t('common.hours24Value') : horarioAtencion.trim();
      const cleanLat = latitud.trim();
      const cleanLon = longitud.trim();
      const latNum = cleanLat === '' ? NaN : Number(cleanLat);
      const lonNum = cleanLon === '' ? NaN : Number(cleanLon);

      if (!cleanBranchName || cleanBranchName.length > 150) {
        setStatusBanner({
          type: 'error',
          text: t('errors.validation.branchNameRequired'),
        });
        return;
      }
      if (!cleanAddress || cleanAddress.length > 500) {
        setStatusBanner({
          type: 'error',
          text: t('errors.validation.addressRequired'),
        });
        return;
      }
      if (cleanBranchPhone.length > 30) {
        setStatusBanner({
          type: 'error',
          text: t('errors.validation.branchPhoneMaxLength'),
        });
        return;
      }
      if (cleanHorario.length > 100) {
        setStatusBanner({
          type: 'error',
          text: t('errors.validation.scheduleMaxLength'),
        });
        return;
      }
      if (!Number.isFinite(latNum) || latNum < -90 || latNum > 90) {
        setStatusBanner({
          type: 'error',
          text: t('errors.validation.latInvalid'),
        });
        return;
      }
      if (!Number.isFinite(lonNum) || lonNum < -180 || lonNum > 180) {
        setStatusBanner({
          type: 'error',
          text: t('errors.validation.lonInvalid'),
        });
        return;
      }

      branchPayload = {
        nombre_sucursal: cleanBranchName,
        direccion: cleanAddress,
        horario_atencion: cleanHorario || null,
        telefono_sucursal: cleanBranchPhone || null,
        latitud: latNum,
        longitud: lonNum,
      };
    }

    setIsSaving(true);
    let perfilUpdated = false;
    try {
      // DTO allowlist estricto: nunca se envían rif, email, activo ni id_farmacia
      await farmaciaApi.updatePerfil({
        nombre: cleanName,
        telefono: cleanPhone || null,
      });
      perfilUpdated = true;

      if (activeSucursal && branchPayload) {
        await farmaciaApi.updateSucursal(activeSucursal.id_sucursal, branchPayload);
      }

      await refreshProfile();
      setIsEditingLocation(false);
      setStatusBanner({
        type: 'success',
        text: t('notifications.profile.saveSuccess'),
      });
    } catch (err) {
      if (perfilUpdated) {
        try {
          await refreshProfile();
        } catch (refreshErr) {
          // Mantener error principal del guardado
          console.warn(
            '[Perfil] No se pudo resincronizar el perfil tras fallo parcial de guardado:',
            refreshErr?.message || refreshErr
          );
        }
      }
      setStatusBanner({
        type: 'error',
        text: resolveError(err, 'notifications.profile.saveFailed'),
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Box as="form" onSubmit={handleSubmit} w="100%">
      {/* HEADER DE VISTA */}
      <Flex
        justify="space-between"
        align={{ base: 'flex-start', md: 'center' }}
        wrap="wrap"
        gap={4}
        mb={6}
      >
        <Box>
          <Heading as="h1" size="lg" color="gray.900" fontWeight="700" mb={1}>
            {t('profile.title')}
          </Heading>
          <Text fontSize="sm" color="gray.500">
            {t('profile.subtitle', { name: farmacia.nombre })}
          </Text>
        </Box>

        <HStack
          bg="brand.subtle"
          color="brand.solid"
          px={3.5}
          py={2}
          borderRadius="lg"
          gap={2}
          fontSize="xs"
          fontWeight="600"
        >
          <FiLock size={13} />
          <Text>{t('profile.verifiedFiscalBadge')}</Text>
        </HStack>
      </Flex>

      {statusBanner && (
        <Flex
          role="alert"
          bg={statusBanner.type === 'success' ? 'status.successBg' : 'status.dangerBg'}
          border="1px solid"
          borderColor={statusBanner.type === 'success' ? 'status.successBorder' : 'status.dangerBorder'}
          borderRadius="xl"
          px={5}
          py={3.5}
          mb={6}
          align="center"
          gap={2.5}
        >
          {statusBanner.type === 'success' && (
            <Icon color="status.successAccent">
              <FiCheckCircle />
            </Icon>
          )}
          <Text
            fontSize="sm"
            fontWeight="500"
            color={statusBanner.type === 'success' ? 'status.successFgStrong' : 'status.dangerFg'}
          >
            {statusBanner.text}
          </Text>
        </Flex>
      )}

      {/* GRID PRINCIPAL */}
      <Grid templateColumns={{ base: '1fr', lg: '1.35fr 0.9fr' }} gap={6} alignItems="start">
        {/* INFORMACIÓN DEL ESTABLECIMIENTO */}
        <Box bg="white" borderRadius="xl" border="1px solid" borderColor="gray.200" p={6}>
          <Flex justify="space-between" align="baseline" mb={5} wrap="wrap" gap={2}>
            <Text fontWeight="700" fontSize="md" color="gray.900">
              {t('profile.businessInfoTitle')}
            </Text>
            <Badge colorPalette="blue" variant="subtle">
              {t('profile.authorizedFieldsBadge')}
            </Badge>
          </Flex>

          {/* Tipo de establecimiento (bloqueado post-verificación) */}
          <Box mb={5}>
            <Text fontSize="xs" fontWeight="600" color="gray.600" mb={2}>
              {t('profile.storeTypeVerifiedLabel')}
            </Text>
            <Flex
              align="center"
              justify="space-between"
              px={4}
              py={3}
              borderRadius="lg"
              border="1px solid"
              borderColor="gray.200"
              bg="app.canvas"
            >
              <HStack gap={2.5}>
                <Icon color="brand.solid" boxSize={4}>
                  <FiPlus strokeWidth={3} />
                </Icon>
                <Text fontSize="sm" fontWeight="600" color="gray.700">
                  {t('profile.pharmacyLabel')}
                </Text>
              </HStack>
              <HStack gap={1.5} color="gray.500" fontSize="xs">
                <FiLock size={12} />
                <Text>{t('profile.notEditable')}</Text>
              </HStack>
            </Flex>
          </Box>

          <Grid templateColumns={{ base: '1fr', sm: '1fr 1fr' }} gap={4} mb={4}>
            <Field.Root required>
              <Field.Label fontSize="xs" fontWeight="600" color="gray.600">
                {t('profile.nameLabel')}
              </Field.Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={150}
                disabled={isSaving}
                borderColor="gray.200"
                borderRadius="lg"
                fontSize="sm"
              />
            </Field.Root>

            <Field.Root disabled>
              <Field.Label fontSize="xs" fontWeight="600" color="gray.600">
                {t('profile.rifLockedLabel')}
              </Field.Label>
              <Input
                value={farmacia.rif || ''}
                readOnly
                disabled
                bg="gray.50"
                borderColor="gray.200"
                borderRadius="lg"
                fontSize="sm"
              />
            </Field.Root>

            <Field.Root>
              <Field.Label fontSize="xs" fontWeight="600" color="gray.600">
                {t('profile.phoneLabel')}
              </Field.Label>
              <Input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                maxLength={50}
                disabled={isSaving}
                borderColor="gray.200"
                borderRadius="lg"
                fontSize="sm"
              />
            </Field.Root>

            <Field.Root disabled>
              <Field.Label fontSize="xs" fontWeight="600" color="gray.600">
                {t('profile.emailLockedLabel')}
              </Field.Label>
              <Input
                type="email"
                value={farmacia.email || ''}
                readOnly
                disabled
                bg="gray.50"
                borderColor="gray.200"
                borderRadius="lg"
                fontSize="sm"
              />
            </Field.Root>
          </Grid>

          {activeSucursal && (
            <>
              <Separator my={5} />
              <Text fontWeight="700" fontSize="sm" color="gray.800" mb={4}>
                {t('profile.activeBranchTitle', { branch: activeSucursal.nombre_sucursal })}
              </Text>

              <Grid templateColumns={{ base: '1fr', sm: '1fr 1fr' }} gap={4} mb={4}>
                <Field.Root required>
                  <Field.Label fontSize="xs" fontWeight="600" color="gray.600">
                    {t('profile.branchNameLabel')}
                  </Field.Label>
                  <Input
                    value={branchName}
                    onChange={(e) => setBranchName(e.target.value)}
                    maxLength={150}
                    disabled={isSaving}
                    borderColor="gray.200"
                    borderRadius="lg"
                    fontSize="sm"
                  />
                </Field.Root>

                <Field.Root>
                  <Field.Label fontSize="xs" fontWeight="600" color="gray.600">
                    {t('profile.branchPhoneLabel')}
                  </Field.Label>
                  <Input
                    value={branchPhone}
                    onChange={(e) => setBranchPhone(e.target.value)}
                    maxLength={30}
                    disabled={isSaving}
                    borderColor="gray.200"
                    borderRadius="lg"
                    fontSize="sm"
                  />
                </Field.Root>
              </Grid>

              <Field.Root required mb={5}>
                <Field.Label fontSize="xs" fontWeight="600" color="gray.600">
                  {t('profile.addressLabel')}
                </Field.Label>
                <Input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  maxLength={500}
                  disabled={isSaving}
                  borderColor="gray.200"
                  borderRadius="lg"
                  fontSize="sm"
                />
              </Field.Root>
            </>
          )}

          <Box bg="brand.infoBg" borderRadius="xl" p={4}>
            <Text fontSize="xs" fontWeight="700" color="brand.solid" mb={1}>
              {t('profile.fiscalProtectionTitle')}
            </Text>
            <Text fontSize="xs" color="gray.500" lineHeight="tall">
              {t('profile.fiscalProtectionDescription')}
            </Text>
          </Box>
        </Box>

        {/* UBICACIÓN + HORARIO SEMANAL */}
        {activeSucursal && (
          <Box bg="white" borderRadius="xl" border="1px solid" borderColor="gray.200" p={6}>
            <Flex justify="space-between" align="center" mb={4}>
              <Text fontWeight="700" fontSize="md" color="gray.900">
                {t('profile.locationTitle')}
              </Text>
              <Text fontSize="xs" fontWeight="600" color="brand.solid">
                {t('profile.privatePinBadge')}
              </Text>
            </Flex>

            <Box
              position="relative"
              h="150px"
              bg="app.mutedBg"
              borderRadius="xl"
              border="1px solid"
              borderColor="gray.200"
              overflow="hidden"
              mb={2.5}
            >
              <Box position="absolute" top="26px" left="12px" w="95px" h="28px" bg="white" borderRadius="sm" />
              <Box position="absolute" top="26px" left="122px" w="110px" h="28px" bg="white" borderRadius="sm" />
              <Box position="absolute" top="26px" right="12px" w="95px" h="28px" bg="white" borderRadius="sm" />
              <Box position="absolute" top="68px" left="12px" w="95px" h="36px" bg="white" borderRadius="sm" />
              <Box position="absolute" top="68px" left="195px" w="85px" h="36px" bg="status.successSubtle" borderRadius="sm" />
              <Box position="absolute" top="68px" right="12px" w="95px" h="36px" bg="white" borderRadius="sm" />

              <Flex position="absolute" inset={0} align="center" justify="center" pointerEvents="none">
                <Icon color="brand.solid" boxSize={7}>
                  <FaMapMarkerAlt />
                </Icon>
              </Flex>
            </Box>

            <Flex justify="space-between" align="center" mb={isEditingLocation ? 3 : 5}>
              <Text fontSize="xs" color="gray.500">
                {latitud}, {longitud}
              </Text>
              <Button
                type="button"
                variant="plain"
                p={0}
                h="auto"
                fontSize="xs"
                fontWeight="600"
                color="brand.solid"
                onClick={() => setIsEditingLocation((prev) => !prev)}
              >
                {isEditingLocation ? t('profile.closeAdjust') : t('profile.adjustLocation')}{' '}
                <FiArrowUpRight />
              </Button>
            </Flex>

            {isEditingLocation && (
              <Grid templateColumns="1fr 1fr" gap={3} mb={5}>
                <Field.Root>
                  <Field.Label fontSize="xs" color="gray.600">
                    {t('profile.latRangeLabel')}
                  </Field.Label>
                  <Input
                    size="sm"
                    type="number"
                    step="any"
                    min={-90}
                    max={90}
                    disabled={isSaving}
                    value={latitud}
                    onChange={(e) => setLatitud(e.target.value)}
                  />
                </Field.Root>
                <Field.Root>
                  <Field.Label fontSize="xs" color="gray.600">
                    {t('profile.lonRangeLabel')}
                  </Field.Label>
                  <Input
                    size="sm"
                    type="number"
                    step="any"
                    min={-180}
                    max={180}
                    disabled={isSaving}
                    value={longitud}
                    onChange={(e) => setLongitud(e.target.value)}
                  />
                </Field.Root>
              </Grid>
            )}

            {/* Horario semanal */}
            <Flex justify="space-between" align="center" mb={3}>
              <Text fontWeight="700" fontSize="sm" color="gray.900">
                {t('profile.weeklyScheduleTitle')}
              </Text>

              <Switch.Root
                size="sm"
                gap={2}
                checked={is24Hours}
                disabled={isSaving}
                onCheckedChange={(e) => {
                  setIs24Hours(e.checked);
                  if (!e.checked && /24\s*h/i.test(horarioAtencion)) {
                    setHorarioAtencion('08:00-20:00');
                  }
                }}
              >
                <Switch.HiddenInput />
                <Switch.Label fontSize="xs" color="gray.500">
                  {t('profile.hours24Label')}
                </Switch.Label>
                <Switch.Control>
                  <Switch.Thumb />
                </Switch.Control>
              </Switch.Root>
            </Flex>

            {!is24Hours && (
              <Field.Root mb={4}>
                <Field.Label fontSize="xs" color="gray.600">
                  {t('profile.publishedScheduleLabel')}
                </Field.Label>
                <Input
                  size="sm"
                  maxLength={100}
                  disabled={isSaving}
                  value={horarioAtencion}
                  onChange={(e) => setHorarioAtencion(e.target.value)}
                />
              </Field.Root>
            )}

            <VStack gap={2} align="stretch">
              {WEEKLY_PREVIEW.map((item) => {
                const isClosedDay = !is24Hours && item.closed;
                return (
                  <Flex key={item.dayKey} justify="space-between" align="center" fontSize="xs">
                    <Text color="gray.600" fontWeight="500">
                      {t(item.dayKey)}
                    </Text>
                    <Text
                      color={isClosedDay ? 'gray.400' : 'gray.800'}
                      fontWeight={isClosedDay ? '400' : '600'}
                    >
                      {is24Hours ? '00:00 — 23:59' : item.hours || t('common.closed')}
                    </Text>
                  </Flex>
                );
              })}
            </VStack>
          </Box>
        )}
      </Grid>

      {/* FOOTER DE ACCIÓN */}
      <Flex justify="space-between" align="center" wrap="wrap" gap={4} mt={6}>
        <Text fontSize="xs" color="gray.400">
          {t('profile.footerNote')}
        </Text>

        <Button
          type="submit"
          bg="brand.solid"
          color="white"
          _hover={{ bg: 'brand.solidHover' }}
          px={6}
          h="44px"
          borderRadius="lg"
          fontWeight="600"
          fontSize="sm"
          loading={isSaving}
          disabled={isSaving}
        >
          {t('profile.saveButton')}
        </Button>
      </Flex>
    </Box>
  );
}

export const ProfileView = () => {
  const { farmacia, activeSucursal, refreshProfile } = useAuth();
  const { t } = useI18n();

  if (!farmacia) {
    return (
      <Box bg="white" border="1px solid" borderColor="gray.200" borderRadius="xl" p={8} textAlign="center">
        <Heading as="h1" size="md" color="gray.900" mb={2}>
          {t('profile.title')}
        </Heading>
        <Text fontSize="sm" color="gray.500">
          {t('notifications.profile.noEstablishment')}
        </Text>
      </Box>
    );
  }

  return (
    <ProfileForm
      key={`${farmacia.id_farmacia}-${activeSucursal?.id_sucursal ?? 'none'}`}
      farmacia={farmacia}
      activeSucursal={activeSucursal}
      refreshProfile={refreshProfile}
    />
  );
};

export default ProfileView;
