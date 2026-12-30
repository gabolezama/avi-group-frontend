import { createSystem, defaultConfig, defineConfig } from '@chakra-ui/react';

const aviConfig = defineConfig({
  theme: {
    tokens: {
      colors: {
        brand: {
          50: { value: '#F3F8FF' },
          100: { value: '#EBF4FF' },
          150: { value: '#EAF2FF' },
          200: { value: '#DCEBFE' },
          300: { value: '#BFDBFE' },
          500: { value: '#1B75E8' },
          600: { value: '#1560C4' },
        },
        aviGreen: {
          500: { value: '#2DB83D' },
        },
        surface: {
          canvas: { value: '#F8FAFC' },
          chat: { value: '#FAFCFF' },
          muted: { value: '#F1F5F9' },
          info: { value: '#EFF6FF' },
          infoBorder: { value: '#DBEAFE' },
          subtleBorder: { value: '#E2E8F0' },
          mutedBorder: { value: '#CBD5E1' },
        },
      },
    },
    semanticTokens: {
      colors: {
        brand: {
          solid: { value: '{colors.brand.500}' },
          solidHover: { value: '{colors.brand.600}' },
          subtle: { value: '{colors.brand.100}' },
          subtleHover: { value: '{colors.brand.150}' },
          surface: { value: '{colors.brand.50}' },
          border: { value: '{colors.brand.200}' },
          borderStrong: { value: '{colors.brand.300}' },
          infoBg: { value: '{colors.surface.info}' },
          infoBorder: { value: '{colors.surface.infoBorder}' },
          accent: { value: '{colors.aviGreen.500}' },
        },
        app: {
          canvas: { value: '{colors.surface.canvas}' },
          chatBg: { value: '{colors.surface.chat}' },
          mutedBg: { value: '{colors.surface.muted}' },
          subtleBorder: { value: '{colors.surface.subtleBorder}' },
          mutedBorder: { value: '{colors.surface.mutedBorder}' },
        },
        status: {
          dangerBg: { value: '#FEF2F2' },
          dangerSubtle: { value: '#FEE2E2' },
          dangerBorder: { value: '#FECACA' },
          dangerBorderStrong: { value: '#FCA5A5' },
          dangerFg: { value: '#B91C1C' },
          dangerFgStrong: { value: '#991B1B' },
          successBg: { value: '#ECFDF5' },
          successSubtle: { value: '#DCFCE7' },
          successBorder: { value: '#A7F3D0' },
          successFg: { value: '#15803D' },
          successFgStrong: { value: '#065F46' },
          successAccent: { value: '#059669' },
          successSolidHover: { value: '#166534' },
          warningBg: { value: '#FFFBEB' },
          warningSubtle: { value: '#FEF3C7' },
          warningBorder: { value: '#FDE68A' },
          warningBorderStrong: { value: '#FCD34D' },
          warningFg: { value: '#92400E' },
          warningFgMuted: { value: '#B45309' },
          warningAccent: { value: '#D97706' },
        },
      },
    },
  },
});

export const aviSystem = createSystem(defaultConfig, aviConfig);
