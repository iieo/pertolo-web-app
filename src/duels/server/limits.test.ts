import { afterEach, describe, expect, it, vi } from 'vitest';

import { addressGroup, clientAddress, limitId } from './limits';

const NOON = Date.UTC(2026, 11, 28, 12);
const DAY = 24 * 60 * 60_000;

afterEach(() => vi.unstubAllEnvs());

describe('clientAddress', () => {
  it('believes the header of Vercel before anything a client can send', () => {
    const headers = new Headers({
      'x-forwarded-for': '1.1.1.1',
      'x-vercel-forwarded-for': '203.0.113.7',
    });
    expect(clientAddress(headers)).toBe('203.0.113.7');
  });

  it('takes the entry of the nearest proxy elsewhere', () => {
    expect(clientAddress(new Headers({ 'x-forwarded-for': '1.1.1.1, 203.0.113.7' }))).toBe(
      '203.0.113.7',
    );
  });

  it('gives nothing for missing or broken values', () => {
    expect(clientAddress(new Headers())).toBeNull();
    expect(clientAddress(new Headers({ 'x-forwarded-for': 'somebody' }))).toBeNull();
  });
});

describe('addressGroup', () => {
  it.each([
    ['203.0.113.7', '203.0.113.7'],
    ['::ffff:203.0.113.7', '203.0.113.7'],
    ['2001:db8:1:2:3:4:5:6', '2001:db8:1:2'],
    ['2001:0DB8:1:2::9', '2001:db8:1:2'],
    ['2001:db8::9', '2001:db8:0:0'],
    ['::1', '0:0:0:0'],
  ])('%s counts as %s', (raw, group) => expect(addressGroup(raw)).toBe(group));
});

describe('limitId', () => {
  it('changes with day, secret and kind, and never contains the address', () => {
    vi.stubEnv('BETTER_AUTH_SECRET', 'one');
    const id = limitId('create', '203.0.113.7', NOON);
    expect(id).toMatch(/^[0-9a-f]{64}$/);
    expect(limitId('create', '203.0.113.7', NOON + 60_000)).toBe(id);
    expect(limitId('create', '203.0.113.7', NOON + DAY)).not.toBe(id);
    expect(limitId('miss', '203.0.113.7', NOON)).not.toBe(id);
    vi.stubEnv('BETTER_AUTH_SECRET', 'two');
    expect(limitId('create', '203.0.113.7', NOON)).not.toBe(id);
  });

  it('works without any secret, still keyed', () => {
    vi.stubEnv('BETTER_AUTH_SECRET', '');
    vi.stubEnv('AUTH_SECRET', '');
    vi.stubEnv('BETTER_AUTH_SECRETS', '');
    expect(limitId('create', '203.0.113.7', NOON)).toMatch(/^[0-9a-f]{64}$/);
  });
});
