/**
 * Which documents a window of this app may show. Every window runs the
 * preload, so only the app's own renderer page qualifies: `file:` as a whole
 * does not. Electron-free, so the tests can load it.
 */
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

export function isAppDocumentUrl(
  raw: string,
  rendererHtmlPath: string,
  devServerUrl?: string,
): boolean {
  let url: URL;
  try {
    url = new URL(raw);
    if (url.protocol === 'file:') {
      // Query and hash are fine: the popups are `index.html?logs=1` etc.
      return resolve(fileURLToPath(url)) === resolve(rendererHtmlPath);
    }
    return !!devServerUrl && url.origin === new URL(devServerUrl).origin;
  } catch {
    return false;
  }
}
