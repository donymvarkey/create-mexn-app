import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkUpdate } from '../src/utils/updateCheck.js';
import { getVersion } from '../src/utils/utils.js';

describe('updateCheck', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should detect when a newer version is available', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ version: '99.0.0' }),
    } as Response);

    const result = await checkUpdate();
    expect(result).toEqual({
      hasUpdate: true,
      latest: '99.0.0',
      current: getVersion(),
    });
  });

  it('should not report an update when current version matches latest', async () => {
    const current = getVersion();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ version: current }),
    } as Response);

    const result = await checkUpdate();
    expect(result).toEqual({ hasUpdate: false, current });
  });

  it('should not report an update when local version is ahead of npm', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ version: '0.0.1' }),
    } as Response);

    const result = await checkUpdate();
    expect(result).toEqual({ hasUpdate: false, current: getVersion() });
  });

  it('should return hasUpdate false on HTTP error response', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: false,
      status: 500,
    } as Response);

    const result = await checkUpdate();
    expect(result).toEqual({ hasUpdate: false, current: getVersion() });
  });

  it('should silently handle network errors without throwing', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'));

    const result = await checkUpdate();
    expect(result).toEqual({ hasUpdate: false, current: getVersion() });
  });
});
