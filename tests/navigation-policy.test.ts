/** Which documents an app window may navigate to. */
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, test } from 'vitest';
import { isAppDocumentUrl } from '../apps/desktop/src/main/navigation-policy.js';

const html = resolve('app dir', 'out', 'renderer', 'index.html');
const appUrl = pathToFileURL(html).href;

describe('isAppDocumentUrl', () => {
  test.each([appUrl, `${appUrl}?logs=1&owner=2`, `${appUrl}#x`])('allows %s', (url) => {
    expect(isAppDocumentUrl(url, html)).toBe(true);
  });

  test.each([
    pathToFileURL(join(html, '..', 'other.html')).href,
    pathToFileURL(resolve('downloads', 'index.html')).href,
    'https://example.com/',
    'about:blank',
    'not a url',
  ])('refuses %s', (url) => {
    expect(isAppDocumentUrl(url, html)).toBe(false);
  });

  test('allows the dev server by origin only', () => {
    const dev = 'http://localhost:5173';
    expect(isAppDocumentUrl('http://localhost:5173/?logs=1', html, dev)).toBe(true);
    expect(isAppDocumentUrl('http://localhost:5173.example.com/', html, dev)).toBe(false);
  });
});
