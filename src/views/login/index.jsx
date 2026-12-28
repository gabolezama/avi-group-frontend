import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import {
  Box,
  Button,
  Center,
  Field,
  Heading,
  HStack,
  Icon,
  Input,
  Separator,
  Text,
  VStack,
} from '@chakra-ui/react';
import { FiPlus } from 'react-icons/fi';
import { useAuth } from '../../context/authContext';
import { useI18n } from '../../i18n/i18nContext';

function getSafeRedirectPath(locationState) {
  const fromPath = locationState?.from?.pathname;
  if (
    typeof fromPath === 'string' &&
    fromPath.startsWith('/') &&
    !fromPath.startsWith('//') &&
    !fromPath.includes('\\') &&
    !/^\/login(\/|$)/i.test(fromPath)
  ) {
    return fromPath;
  }
  return '/main';
}

export function LoginView() {
  const { isAuthenticated, login } = useAuth();
  const { t, locale, setLocale, supportedLocales, resolveError } = useI18n();
  const location = useLocation();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const targetPath = getSafeRedirectPath(location.state);

  if (isAuthenticated) {
    return <Navigate to={targetPath} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setErrorMessage(t('errors.validation.loginRequired'));
      return;
    }

    setErrorMessage('');
    setIsSubmitting(true);

    try {
      await login(cleanEmail, password);
      navigate(targetPath, { replace: true });
    } catch (err) {
      setErrorMessage(resolveError(err, 'notifications.login.failed'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Center minH="100vh" bg="app.canvas" px={4} py={8}>
      <Box
        maxW="420px"
        w="100%"
        bg="white"
        border="1px solid"
        borderColor="gray.200"
        borderRadius="xl"
        p={8}
        shadow="sm"
      >
        <VStack align="stretch" gap={6}>
          <Box>
            <HStack justify="space-between" align="center" mb={5}>
              <HStack gap={2}>
                <Icon color="brand.solid" boxSize={7}>
                  <FiPlus strokeWidth={3.5} />
                </Icon>
                <Text
                  fontSize="2xl"
                  fontWeight="800"
                  color="gray.900"
                  letterSpacing="tight"
                >
                  {t('common.brandName')}
                </Text>
              </HStack>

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
            </HStack>

            <Heading as="h1" size="lg" color="gray.900" mb={1}>
              {t('login.title')}
            </Heading>
            <Text fontSize="sm" color="gray.500" lineHeight="tall">
              {t('login.subtitle')}
            </Text>
          </Box>

          <Box as="form" onSubmit={handleSubmit}>
            <VStack align="stretch" gap={4}>
              <Field.Root required>
                <Field.Label fontSize="xs" fontWeight="600" color="gray.700">
                  {t('login.emailLabel')}
                </Field.Label>
                <Input
                  type="email"
                  autoComplete="email"
                  placeholder={t('login.emailPlaceholder')}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={isSubmitting}
                  maxLength={100}
                  borderColor="gray.200"
                  borderRadius="lg"
                  fontSize="sm"
                />
              </Field.Root>

              <Field.Root required>
                <Field.Label fontSize="xs" fontWeight="600" color="gray.700">
                  {t('login.passwordLabel')}
                </Field.Label>
                <Input
                  type="password"
                  autoComplete="current-password"
                  placeholder={t('login.passwordPlaceholder')}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isSubmitting}
                  maxLength={128}
                  borderColor="gray.200"
                  borderRadius="lg"
                  fontSize="sm"
                />
              </Field.Root>

              {errorMessage && (
                <Box
                  role="alert"
                  bg="status.dangerBg"
                  border="1px solid"
                  borderColor="status.dangerBorder"
                  borderRadius="lg"
                  px={3.5}
                  py={2.5}
                >
                  <Text fontSize="xs" color="status.dangerFg" lineHeight="tall">
                    {errorMessage}
                  </Text>
                </Box>
              )}

              <Button
                type="submit"
                bg="brand.solid"
                color="white"
                _hover={{ bg: 'brand.solidHover' }}
                borderRadius="lg"
                h="42px"
                fontWeight="600"
                fontSize="sm"
                mt={1}
                loading={isSubmitting}
                disabled={isSubmitting}
              >
                {t('login.submitButton')}
              </Button>
            </VStack>
          </Box>

          <Separator />

          <Text fontSize="xs" color="gray.500" textAlign="center">
            {t('login.noAccountPrompt')}{' '}
            <Box
              as={Link}
              to="/onboarding"
              color="brand.solid"
              fontWeight="600"
              textDecoration="none"
              _hover={{ textDecoration: 'underline' }}
            >
              {t('login.activateStoreLink')}
            </Box>
          </Text>
        </VStack>
      </Box>
    </Center>
  );
}

export default LoginView;
