import { getVersion, isNewerVersion } from './utils.js';

export interface UpdateCheckResult {
  hasUpdate: boolean;
  latest?: string;
  current: string;
}

/**
 * Checks npm registry asynchronously for a newer published version of create-mexn-app.
 */
export const checkUpdate = async (): Promise<UpdateCheckResult> => {
  const current = getVersion();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 1500);

  try {
    const response = await fetch(
      'https://registry.npmjs.org/create-mexn-app/latest',
      {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      },
    );

    if (response.ok) {
      const data = (await response.json()) as { version?: string };
      if (data.version && isNewerVersion(data.version, current)) {
        return {
          hasUpdate: true,
          latest: data.version,
          current,
        };
      }
    }
  } catch {
    // Ignore network timeouts or offline errors silently
  } finally {
    clearTimeout(timeoutId);
  }
  return { hasUpdate: false, current };
};
