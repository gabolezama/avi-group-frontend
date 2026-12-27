import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { aviSystem } from '../theme.js';

describe('theme — sistema Chakra UI v3 y tokens de diseño AVI', () => {
  it('expone tokens base de marca, acento y superficie con valores hex exactos', () => {
    assert.equal(aviSystem.token('colors.brand.500'), '#1B75E8');
    assert.equal(aviSystem.token('colors.brand.600'), '#1560C4');
    assert.equal(aviSystem.token('colors.brand.100'), '#EBF4FF');
    assert.equal(aviSystem.token('colors.brand.150'), '#EAF2FF');
    assert.equal(aviSystem.token('colors.brand.50'), '#F3F8FF');
    assert.equal(aviSystem.token('colors.brand.200'), '#DCEBFE');
    assert.equal(aviSystem.token('colors.brand.300'), '#BFDBFE');
    assert.equal(aviSystem.token('colors.aviGreen.500'), '#2DB83D');
    assert.equal(aviSystem.token('colors.surface.canvas'), '#F8FAFC');
    assert.equal(aviSystem.token('colors.surface.chat'), '#FAFCFF');
    assert.equal(aviSystem.token('colors.surface.muted'), '#F1F5F9');
    assert.equal(aviSystem.token('colors.surface.info'), '#EFF6FF');
    assert.equal(aviSystem.token('colors.surface.infoBorder'), '#DBEAFE');
  });

  it('compila todos los tokens semánticos AVI a variables CSS de Chakra v3', () => {
    const semanticTokens = [
      'brand.solid',
      'brand.solidHover',
      'brand.subtle',
      'brand.subtleHover',
      'brand.surface',
      'brand.border',
      'brand.borderStrong',
      'brand.infoBg',
      'brand.infoBorder',
      'brand.accent',
      'app.canvas',
      'app.chatBg',
      'app.mutedBg',
      'app.subtleBorder',
      'app.mutedBorder',
      'status.dangerBg',
      'status.dangerSubtle',
      'status.dangerBorder',
      'status.dangerBorderStrong',
      'status.dangerFg',
      'status.dangerFgStrong',
      'status.successBg',
      'status.successSubtle',
      'status.successBorder',
      'status.successFg',
      'status.successFgStrong',
      'status.successAccent',
      'status.successSolidHover',
      'status.warningBg',
      'status.warningSubtle',
      'status.warningBorder',
      'status.warningBorderStrong',
      'status.warningFg',
      'status.warningFgMuted',
      'status.warningAccent',
    ];

    for (const tokenName of semanticTokens) {
      const compiled = aviSystem.css({ color: tokenName });
      assert.match(
        String(compiled.color),
        /^var\(--chakra-colors-/,
        `El token semántico "${tokenName}" no resolvió a variable CSS de Chakra (recibido: ${compiled.color})`
      );
    }
  });

  it('preserva los tokens por defecto de Chakra v3 (defaultConfig intacto)', () => {
    assert.ok(aviSystem.token('colors.gray.900'), 'colors.gray.900 debe seguir disponible');
    assert.equal(aviSystem.token('lineHeights.tall'), 1.625);
  });
});
