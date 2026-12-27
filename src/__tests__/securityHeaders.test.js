import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const ROOT_DIR = new URL('../../', import.meta.url);

function readProjectFile(relativePath) {
  return readFileSync(new URL(relativePath, ROOT_DIR), 'utf8');
}

function parseCspDirectives(cspValue) {
  const directives = new Map();
  for (const rawPart of cspValue.split(';')) {
    const part = rawPart.trim();
    if (!part) continue;
    const [name, ...values] = part.split(/\s+/);
    directives.set(name.toLowerCase(), values);
  }
  return directives;
}

describe('postura de seguridad web — CSP, headers HTTP y SPA rewrite', () => {
  it('deploy/nginx.conf.example define CSP estricta, headers obligatorios, proxy API y SPA rewrite', () => {
    const nginxConf = readProjectFile('deploy/nginx.conf.example');

    const cspMatch = nginxConf.match(/add_header\s+Content-Security-Policy\s+"([^"]+)"\s+always;/);
    assert.ok(cspMatch, 'Falta directiva Content-Security-Policy con flag always en nginx.conf.example');

    const csp = parseCspDirectives(cspMatch[1]);
    assert.deepEqual(csp.get('default-src'), ["'self'"]);
    assert.deepEqual(csp.get('script-src'), ["'self'"]);
    assert.ok(!csp.get('script-src').includes("'unsafe-inline'"));
    assert.ok(!csp.get('script-src').includes("'unsafe-eval'"));
    assert.deepEqual(csp.get('frame-ancestors'), ["'none'"]);
    assert.deepEqual(csp.get('object-src'), ["'none'"]);
    assert.deepEqual(csp.get('base-uri'), ["'self'"]);
    assert.deepEqual(csp.get('form-action'), ["'self'"]);
    assert.ok(csp.has('upgrade-insecure-requests'));
    assert.ok(csp.get('style-src')?.includes("'self'"));

    assert.match(nginxConf, /add_header\s+X-Content-Type-Options\s+"nosniff"\s+always;/);
    assert.match(nginxConf, /add_header\s+X-Frame-Options\s+"DENY"\s+always;/);
    assert.match(
      nginxConf,
      /add_header\s+Referrer-Policy\s+"strict-origin-when-cross-origin"\s+always;/
    );
    assert.match(nginxConf, /add_header\s+Permissions-Policy\s+"[^"]+"\s+always;/);
    assert.match(nginxConf, /add_header\s+Strict-Transport-Security\s+"max-age=\d+/);

    // SPA rewrite sin secuestrar rutas del backend
    assert.match(nginxConf, /try_files\s+\$uri\s+\$uri\/\s+\/index\.html;/);
    assert.match(nginxConf, /location\s+\^~\s+\/api\//);
    assert.match(nginxConf, /location\s+=\s+\/health/);
  });

  it('vite.config.js aplica headers de seguridad y CSP en preview sin romper dev', async () => {
    const { PREVIEW_SECURITY_HEADERS } = await import('../../vite.config.js');
    assert.ok(PREVIEW_SECURITY_HEADERS, 'PREVIEW_SECURITY_HEADERS debe exportarse desde vite.config.js');

    const csp = parseCspDirectives(PREVIEW_SECURITY_HEADERS['Content-Security-Policy']);
    assert.deepEqual(csp.get('default-src'), ["'self'"]);
    assert.deepEqual(csp.get('script-src'), ["'self'"]);
    assert.deepEqual(csp.get('frame-ancestors'), ["'none'"]);
    assert.deepEqual(csp.get('object-src'), ["'none'"]);
    assert.equal(PREVIEW_SECURITY_HEADERS['X-Content-Type-Options'], 'nosniff');
    assert.equal(PREVIEW_SECURITY_HEADERS['X-Frame-Options'], 'DENY');
    assert.equal(
      PREVIEW_SECURITY_HEADERS['Referrer-Policy'],
      'strict-origin-when-cross-origin'
    );
  });

  it('package.json usa react-router directo y elimina el wrapper react-router-dom', () => {
    const pkg = JSON.parse(readProjectFile('package.json'));
    assert.ok(pkg.dependencies?.['react-router'], 'react-router debe estar en dependencies');
    assert.equal(pkg.dependencies?.['react-router-dom'], undefined);
    assert.equal(pkg.devDependencies?.['react-router-dom'], undefined);
  });

  it('index.html mantiene lang="es", favicon PNG y Referrer-Policy sin scripts inline', () => {
    const html = readProjectFile('index.html');
    assert.match(html, /<html\s+lang="es">/);
    assert.match(html, /type="image\/png"\s+href="\/avi-logo\.png"/);
    assert.match(html, /name="referrer"\s+content="strict-origin-when-cross-origin"/);
    assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)[^>]*>/i);
  });
});
