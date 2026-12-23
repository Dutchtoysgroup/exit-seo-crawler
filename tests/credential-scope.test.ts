/**
 * Login data and custom headers belong to the audited site. These crawls run
 * against two hosts (127.0.0.1 and localhost) and check what each received.
 */
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import type { CrawlConfig } from '@freecrawl/shared-types';
import { links, page, startFixtureSite, type FixtureSite } from './support/fixture-site.js';
import { TestProject, fixtureConfig } from './support/crawl.js';

const CREDENTIALS: Partial<CrawlConfig> = {
  auth: { type: 'bearer', token: 'fixture-token' },
  customHeaders: { 'x-fixture-key': 'fixture-key' },
};

describe('credentials stay with the audited site', () => {
  let site: FixtureSite;
  let other: FixtureSite;
  let otherOrigin: string;
  let project: TestProject;

  beforeEach(async () => {
    other = await startFixtureSite({
      '/': page({ title: 'Other site' }),
      '/card.png': { headers: { 'content-type': 'image/png' }, body: 'x' },
      '/app.webmanifest': { headers: { 'content-type': 'application/json' }, body: '{"name":"x"}' },
    });
    otherOrigin = other.origin.replace('127.0.0.1', 'localhost');
    site = await startFixtureSite({
      '/': page({
        title: 'Home',
        head:
          `<meta property="og:image" content="${otherOrigin}/card.png">` +
          `<meta name="twitter:image" content="/own-card.png">` +
          `<link rel="manifest" href="${otherOrigin}/app.webmanifest">`,
        body: links('/about', `${otherOrigin}/`),
      }),
      '/about': page({ title: 'About' }),
    });
    project = new TestProject();
  });

  afterEach(async () => {
    project.dispose();
    await site.close();
    await other.close();
  });

  const seen = (s: FixtureSite, path: string): [unknown, unknown][] =>
    s.requests
      .filter((r) => r.path === path)
      .map((r) => [r.headers['authorization'], r.headers['x-fixture-key']]);

  test.each([false, true])('spider crawl, crawlExternal: %s', async (crawlExternal) => {
    await project.crawl(fixtureConfig(site.url('/'), { ...CREDENTIALS, crawlExternal }));

    for (const path of ['/', '/card.png', '/app.webmanifest']) {
      const requests = seen(other, path);
      expect(requests.length, path).toBeGreaterThan(0);
      for (const r of requests) expect(r, path).toEqual([undefined, undefined]);
    }
    for (const path of ['/about', '/own-card.png']) {
      expect(seen(site, path), path).toContainEqual(['Bearer fixture-token', 'fixture-key']);
    }
  });

  test('list crawl sends them to every listed host', async () => {
    await project.crawl(
      fixtureConfig(site.url('/about'), {
        ...CREDENTIALS,
        mode: 'list',
        urlList: [site.url('/about'), `${otherOrigin}/`],
      }),
    );
    expect(seen(site, '/about')).toContainEqual(['Bearer fixture-token', 'fixture-key']);
    expect(seen(other, '/')).toContainEqual(['Bearer fixture-token', 'fixture-key']);
  });
});
