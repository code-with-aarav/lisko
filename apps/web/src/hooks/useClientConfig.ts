import { useEffect, useState } from 'react';
import type { ClientConfig } from '@lisko/shared';

const OFF: ClientConfig = { googleSignIn: false, gifs: false };
let cached: ClientConfig | null = null;

/** Which optional integrations this server has set up; everything stays hidden until it answers. */
export function useClientConfig(): ClientConfig {
  const [config, setConfig] = useState(cached ?? OFF);
  useEffect(() => {
    if (cached) return;
    let cancelled = false;
    fetch('/api/v1/config')
      .then((r) => (r.ok ? (r.json() as Promise<Partial<ClientConfig>>) : null))
      .then((c) => {
        if (!c) return;
        cached = { googleSignIn: c.googleSignIn === true, gifs: c.gifs === true };
        if (!cancelled) setConfig(cached);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);
  return config;
}
