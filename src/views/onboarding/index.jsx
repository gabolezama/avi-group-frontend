import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import {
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
import { FiArrowUpRight, FiPlus } from 'react-icons/fi';
import { FaMapMarkerAlt } from 'react-icons/fa';
import { useAuth } from '../../context/authContext';
import { useI18n } from '../../i18n/i18nContext';
import { farmaciaApi } from '../../services/api';
import { validateRif } from '../../utils/textSearch';

const DEFAULT_SCHEDULE = [
  { dayKey: 'common.days.monday', hours: '08:00 — 20:00', closed: false },
  { dayKey: 'common.days.tuesday', hours: '08:00 — 20:00', closed: false },
  { dayKey: 'common.days.wednesday', hours: '08:00 — 20:00', closed: false },
  { dayKey: 'common.days.thursday', hours: '08:00 — 20:00', closed: false },
  { dayKey: 'common.days.friday', hours: '08:00 — 20:00', closed: false },
  { dayKey: 'common.days.saturday', hours: '09:00 — 18:00', closed: false },
  { dayKey: 'common.days.sunday', hours: null, closed: true },
];

export function OnboardingView() {
  const navigate = useNavigate();
  const { isAuthenticated, login } = useAuth();
  const { t, locale, setLocale, supportedLocales, resolveError } = useI18n();

  const [storeType, setStoreType] = useState('pharmacy');
  const [name, setName] = useState('');
  const [rif, setRif] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [branchName, setBranchName] = useState(() => t('common.mainBranchDefault'));
  const [address, setAddress] = useState('');
  const [is24Hours, setIs24Hours] = useState(false);
  const [scheduleText, setScheduleText] = useState(() => t('common.defaultScheduleText'));
  const [latitud, setLatitud] = useState('8.2971');
  const [longitud, setLongitud] = useState('-62.7254');
  const [isEditingLocation, setIsEditingLocation] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/main" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    setErrorMessage('');

    const cleanName = name.trim();
    const rifCheck = validateRif(rif);
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.trim();
    const cleanBranch = branchName.trim() || t('common.mainBranchDefault');
    const cleanAddress = address.trim();
    const cleanLat = latitud.trim();
    const cleanLon = longitud.trim();
    const latNum = cleanLat === '' ? NaN : Number(cleanLat);
    const lonNum = cleanLon === '' ? NaN : Number(cleanLon);

    if (!cleanName || cleanName.length > 150) {
      setErrorMessage(t('errors.validation.businessNameRequired'));
      return;
    }
    if (!rifCheck.ok) {
      setErrorMessage(rifCheck.error);
      return;
    }
    if (!cleanEmail || cleanEmail.length > 100) {
      setErrorMessage(t('errors.validation.emailInvalid'));
      return;
    }
    if (password.length < 8 || password.length > 128) {
      setErrorMessage(t('errors.validation.passwordLength'));
      return;
    }
    if (!cleanAddress || cleanAddress.length > 500) {
      setErrorMessage(t('errors.validation.addressRequired'));
      return;
    }
    if (!Number.isFinite(latNum) || latNum < -90 || latNum > 90) {
      setErrorMessage(t('errors.validation.latInvalid'));
      return;
    }
    if (!Number.isFinite(lonNum) || lonNum < -180 || lonNum > 180) {
      setErrorMessage(t('errors.validation.lonInvalid'));
      return;
    }

    setIsSubmitting(true);
    try {
      await farmaciaApi.register({
        nombre: cleanName,
        rif: rifCheck.value,
        email: cleanEmail,
        password,
        telefono: cleanPhone || undefined,
        sucursales: [
          {
            nombre_sucursal: cleanBranch,
            direccion: cleanAddress,
            latitud: latNum,
            longitud: lonNum,
            horario_atencion: is24Hours
              ? t('common.hours24Value')
              : scheduleText.trim().slice(0, 100) || '08:00-20:00',
            telefono_sucursal: cleanPhone.slice(0, 30) || undefined,
          },
        ],
      });

      await login(cleanEmail, password);
      navigate('/main', { replace: true });
    } catch (err) {
      setErrorMessage(resolveError(err, 'notifications.onboarding.failed'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Flex direction="column" minH="100vh" bg="app.canvas">
      {/* TOPBAR ONBOARDING */}
      <Flex
        as="header"
        h="60px"
        bg="white"
        borderBottom="1px solid"
        borderColor="gray.200"
        px={{ base: 4, md: 8 }}
        align="center"
        justify="space-between"
      >
        <HStack gap={2}>
          <Icon color="brand.solid" boxSize={6}>
            <FiPlus strokeWidth={3.5} />
          </Icon>
          <Text fontSize="xl" fontWeight="800" color="gray.900" letterSpacing="tight">
            {t('common.brandName')}
          </Text>
        </HStack>

        <Text fontSize="sm" color="gray.500" display={{ base: 'none', sm: 'block' }}>
          {t('common.brandFullName')}
        </Text>

        <HStack gap={4}>
          <Text fontSize="xs" color="gray.500">
            {t('onboarding.stepPrefix')}{' '}
            <Text as="span" fontWeight="700" color="gray.800">
              01
            </Text>{' '}
            / 01
          </Text>
          <Box
            as="select"
            aria-label={t('common.languageLabel')}
            px={2}
            py={1}
            fontSize="xs"
            bg="app.canvas"
            border="1px solid"
            borderColor="gray.200"
            borderRadius="md"
            color="gray.700"
            value={locale}
            onChange={(e) => setLocale(e.target.value)}
          >
            {supportedLocales.map((code) => (
              <option key={code} value={code}>
                {t(`common.languages.${code}`)}
              </option>
            ))}
          </Box>
          <Box
            as={Link}
            to="/login"
            fontSize="xs"
            fontWeight="600"
            color="brand.solid"
            textDecoration="none"
            _hover={{ textDecoration: 'underline' }}
          >
            {t('onboarding.loginLink')}
          </Box>
        </HStack>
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
        <Flex
          justify="space-between"
          align={{ base: 'flex-start', md: 'center' }}
          wrap="wrap"
          gap={4}
          mb={6}
        >
          <Box>
            <Heading as="h1" size="lg" color="gray.900" fontWeight="700" mb={1}>
              {t('onboarding.title')}
            </Heading>
            <Text fontSize="sm" color="gray.500">
              {t('onboarding.subtitle')}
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
            fontWeight="700"
          >
            <Text>01</Text>
            <Text fontWeight="600">{t('onboarding.stepBadge')}</Text>
          </HStack>
        </Flex>

        {errorMessage && (
          <Box
            role="alert"
            bg="status.dangerBg"
            border="1px solid"
            borderColor="status.dangerBorder"
            borderRadius="xl"
            px={5}
            py={3.5}
            mb={6}
          >
            <Text fontSize="sm" color="status.dangerFg">
              {errorMessage}
            </Text>
          </Box>
        )}

        <Grid templateColumns={{ base: '1fr', lg: '1.35fr 0.9fr' }} gap={6} alignItems="start">
          {/* INFORMACIÓN DE MI LOCAL */}
          <Box bg="white" borderRadius="xl" border="1px solid" borderColor="gray.200" p={6}>
            <Flex justify="space-between" align="baseline" mb={5} wrap="wrap" gap={2}>
              <Text fontWeight="700" fontSize="md" color="gray.900">
                {t('onboarding.businessInfoTitle')}
              </Text>
              <Text fontSize="xs" color="gray.400">
                {t('onboarding.requiredHint')}
              </Text>
            </Flex>

            {/* Tipo de establecimiento */}
            <Box mb={5}>
              <Text fontSize="xs" fontWeight="600" color="gray.600" mb={2}>
                {t('onboarding.storeTypeLabel')}
              </Text>
              <Grid templateColumns={{ base: '1fr', sm: '1fr 1fr' }} gap={3}>
                <Button
                  type="button"
                  variant="outline"
                  justifyContent="space-between"
                  px={4}
                  py={3}
                  h="auto"
                  borderRadius="lg"
                  borderWidth="1.5px"
                  borderColor={storeType === 'pharmacy' ? 'brand.solid' : 'gray.200'}
                  bg={storeType === 'pharmacy' ? 'brand.surface' : 'white'}
                  onClick={() => setStoreType('pharmacy')}
                >
                  <HStack gap={2.5}>
                    <Icon color={storeType === 'pharmacy' ? 'brand.solid' : 'gray.400'} boxSize={4}>
                      <FiPlus strokeWidth={3} />
                    </Icon>
                    <Text
                      fontSize="sm"
                      fontWeight="600"
                      color={storeType === 'pharmacy' ? 'brand.solid' : 'gray.600'}
                    >
                      {t('onboarding.storeTypePharmacy')}
                    </Text>
                  </HStack>
                  <Box
                    w="10px"
                    h="10px"
                    borderRadius="full"
                    bg={storeType === 'pharmacy' ? 'brand.solid' : 'transparent'}
                    border={storeType === 'pharmacy' ? 'none' : '1.5px solid'}
                    borderColor={storeType === 'pharmacy' ? undefined : 'app.mutedBorder'}
                  />
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  justifyContent="space-between"
                  px={4}
                  py={3}
                  h="auto"
                  borderRadius="lg"
                  borderWidth="1.5px"
                  borderColor="gray.200"
                  bg="gray.50"
                  disabled
                >
                  <Text fontSize="sm" fontWeight="500" color="gray.400">
                    {t('onboarding.storeTypeLabSoon')}
                  </Text>
                </Button>
              </Grid>
            </Box>

            <Grid templateColumns={{ base: '1fr', sm: '1fr 1fr' }} gap={4} mb={4}>
              <Field.Root required>
                <Field.Label fontSize="xs" fontWeight="600" color="gray.600">
                  {t('onboarding.nameLabel')}
                </Field.Label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={150}
                  placeholder={t('onboarding.namePlaceholder')}
                  borderColor="gray.200"
                  borderRadius="lg"
                  fontSize="sm"
                />
              </Field.Root>

              <Field.Root required>
                <Field.Label fontSize="xs" fontWeight="600" color="gray.600">
                  {t('onboarding.rifLabel')}
                </Field.Label>
                <Input
                  value={rif}
                  onChange={(e) => setRif(e.target.value)}
                  maxLength={30}
                  placeholder={t('onboarding.rifPlaceholder')}
                  borderColor="gray.200"
                  borderRadius="lg"
                  fontSize="sm"
                />
              </Field.Root>

              <Field.Root>
                <Field.Label fontSize="xs" fontWeight="600" color="gray.600">
                  {t('onboarding.phoneLabel')}
                </Field.Label>
                <Input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  maxLength={50}
                  placeholder={t('onboarding.phonePlaceholder')}
                  borderColor="gray.200"
                  borderRadius="lg"
                  fontSize="sm"
                />
              </Field.Root>

              <Field.Root required>
                <Field.Label fontSize="xs" fontWeight="600" color="gray.600">
                  {t('onboarding.emailLabel')}
                </Field.Label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  maxLength={100}
                  placeholder={t('onboarding.emailPlaceholder')}
                  borderColor="gray.200"
                  borderRadius="lg"
                  fontSize="sm"
                />
              </Field.Root>

              <Field.Root required>
                <Field.Label fontSize="xs" fontWeight="600" color="gray.600">
                  {t('onboarding.passwordLabel')}
                </Field.Label>
                <Input
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={8}
                  maxLength={128}
                  placeholder={t('onboarding.passwordPlaceholder')}
                  borderColor="gray.200"
                  borderRadius="lg"
                  fontSize="sm"
                />
              </Field.Root>

              <Field.Root required>
                <Field.Label fontSize="xs" fontWeight="600" color="gray.600">
                  {t('onboarding.branchNameLabel')}
                </Field.Label>
                <Input
                  value={branchName}
                  onChange={(e) => setBranchName(e.target.value)}
                  maxLength={150}
                  placeholder={t('onboarding.branchNamePlaceholder')}
                  borderColor="gray.200"
                  borderRadius="lg"
                  fontSize="sm"
                />
              </Field.Root>
            </Grid>

            <Field.Root required mb={5}>
              <Field.Label fontSize="xs" fontWeight="600" color="gray.600">
                {t('onboarding.addressLabel')}
              </Field.Label>
              <Input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                maxLength={500}
                placeholder={t('onboarding.addressPlaceholder')}
                borderColor="gray.200"
                borderRadius="lg"
                fontSize="sm"
              />
            </Field.Root>

            <Separator mb={5} />

            <Box bg="brand.infoBg" borderRadius="xl" p={4}>
              <Text fontSize="xs" fontWeight="700" color="brand.solid" mb={1}>
                {t('onboarding.privacyTitle')}
              </Text>
              <Text fontSize="xs" color="gray.500" lineHeight="tall">
                {t('onboarding.privacyDescription')}
              </Text>
            </Box>
          </Box>

          {/* UBICACIÓN + HORARIO SEMANAL */}
          <Box bg="white" borderRadius="xl" border="1px solid" borderColor="gray.200" p={6}>
            <Flex justify="space-between" align="center" mb={4}>
              <Text fontWeight="700" fontSize="md" color="gray.900">
                {t('onboarding.locationTitle')}
              </Text>
              <Text fontSize="xs" fontWeight="600" color="brand.solid">
                {t('onboarding.privatePinBadge')}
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
                {isEditingLocation ? t('onboarding.hideCoords') : t('onboarding.adjustLocation')}{' '}
                <FiArrowUpRight />
              </Button>
            </Flex>

            {isEditingLocation && (
              <Grid templateColumns="1fr 1fr" gap={3} mb={5}>
                <Field.Root>
                  <Field.Label fontSize="xs" color="gray.600">
                    {t('onboarding.latLabel')}
                  </Field.Label>
                  <Input
                    size="sm"
                    type="number"
                    step="any"
                    min={-90}
                    max={90}
                    value={latitud}
                    onChange={(e) => setLatitud(e.target.value)}
                  />
                </Field.Root>
                <Field.Root>
                  <Field.Label fontSize="xs" color="gray.600">
                    {t('onboarding.lonLabel')}
                  </Field.Label>
                  <Input
                    size="sm"
                    type="number"
                    step="any"
                    min={-180}
                    max={180}
                    value={longitud}
                    onChange={(e) => setLongitud(e.target.value)}
                  />
                </Field.Root>
              </Grid>
            )}

            <Flex justify="space-between" align="center" mb={3}>
              <Text fontWeight="700" fontSize="sm" color="gray.900">
                {t('onboarding.weeklyScheduleTitle')}
              </Text>

              <Switch.Root
                size="sm"
                gap={2}
                checked={is24Hours}
                onCheckedChange={(e) => setIs24Hours(e.checked)}
              >
                <Switch.HiddenInput />
                <Switch.Label fontSize="xs" color="gray.500">
                  {t('onboarding.hours24Label')}
                </Switch.Label>
                <Switch.Control>
                  <Switch.Thumb />
                </Switch.Control>
              </Switch.Root>
            </Flex>

            {!is24Hours && (
              <Field.Root mb={3}>
                <Field.Label fontSize="xs" color="gray.600">
                  {t('onboarding.scheduleSummaryLabel')}
                </Field.Label>
                <Input
                  size="sm"
                  maxLength={100}
                  value={scheduleText}
                  onChange={(e) => setScheduleText(e.target.value)}
                />
              </Field.Root>
            )}

            <VStack gap={2} align="stretch">
              {DEFAULT_SCHEDULE.map((item) => {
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
        </Grid>

        <Flex justify="space-between" align="center" wrap="wrap" gap={4} mt={6}>
          <Text fontSize="xs" color="gray.400">
            {t('onboarding.footerNote')}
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
            loading={isSubmitting}
            disabled={isSubmitting}
          >
            {t('onboarding.submitButton')}
          </Button>
        </Flex>
      </Box>
    </Flex>
  );
}

export default OnboardingView;
