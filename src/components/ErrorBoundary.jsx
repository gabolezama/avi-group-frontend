import { Component } from 'react';
import {
  Box,
  Button,
  Center,
  Heading,
  HStack,
  Text,
  VStack,
} from '@chakra-ui/react';
import { t } from '../i18n';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    if (import.meta.env.DEV) {
      console.error('[ErrorBoundary] Error de renderizado:', error?.message);
    }
  }

  handleReset = () => {
    this.setState({ hasError: false });
  };

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <Center minH="100vh" bg="app.canvas" px={4}>
          <Box
            maxW="440px"
            w="100%"
            bg="white"
            border="1px solid"
            borderColor="gray.200"
            borderRadius="xl"
            p={8}
            textAlign="center"
            shadow="sm"
          >
            <VStack gap={4}>
              <Heading as="h1" size="md" color="gray.900">
                {t('errors.boundary.title')}
              </Heading>
              <Text fontSize="sm" color="gray.600" lineHeight="tall">
                {t('errors.boundary.description')}
              </Text>
              <HStack gap={3} pt={2}>
                <Button
                  variant="outline"
                  borderColor="gray.300"
                  color="gray.700"
                  size="sm"
                  onClick={this.handleReset}
                >
                  {t('errors.boundary.retry')}
                </Button>
                <Button
                  bg="brand.solid"
                  color="white"
                  _hover={{ bg: 'brand.solidHover' }}
                  size="sm"
                  onClick={this.handleReload}
                >
                  {t('errors.boundary.reload')}
                </Button>
              </HStack>
            </VStack>
          </Box>
        </Center>
      );
    }

    return this.props.children;
  }
}
