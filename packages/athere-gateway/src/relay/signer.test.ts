import { afterEach, describe, expect, it, vi } from 'vitest';
import { Signer } from './signer.js';

afterEach(() => void vi.useRealTimers());

describe('Signer', () => {
  it('accepts what it signed', async () => {
    const headers = new Headers(await new Signer('secret').sign('body'));

    expect(await new Signer('secret').verify(headers, 'body')).toBe(true);
  });

  it('turns away another body or secret', async () => {
    const headers = new Headers(await new Signer('secret').sign('body'));

    expect(await new Signer('secret').verify(headers, 'other')).toBe(false);
    expect(await new Signer('other').verify(headers, 'body')).toBe(false);
  });

  it('turns away one that is five minutes old', async () => {
    vi.useFakeTimers();
    const headers = new Headers(await new Signer('secret').sign('body'));
    vi.advanceTimersByTime(5 * 60 * 1000);

    expect(await new Signer('secret').verify(headers, 'body')).toBe(false);
  });

  it.each([
    {},
    { 'x-relay-timestamp': 'never', 'x-relay-signature': 'AAAA' },
    { 'x-relay-timestamp': String(Date.now()), 'x-relay-signature': '%' },
  ])('turns away headers that make no sense (%j)', async (headers) => {
    const sent = new Headers(headers as Record<string, string>);

    expect(await new Signer('secret').verify(sent, 'body')).toBe(false);
  });
});
