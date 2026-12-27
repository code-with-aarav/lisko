import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { AvatarId } from '@lisko/shared';
import {
  deriveKey,
  fetchVault,
  forgetKey,
  openManifest,
  openPhoto,
  recallKey,
  rememberKey,
  type CrewManifest,
  type CrewMember,
  type CrewPhoto,
} from './vault';

interface CrewState {
  /** absent: this build has no friend photos. */
  status: 'checking' | 'absent' | 'locked' | 'open';
  crew: CrewManifest | null;
  unlock: (passcode: string) => Promise<boolean>;
  lock: () => void;
  loadPhoto: (src: string) => Promise<string>;
}

const CrewContext = createContext<CrewState>({
  status: 'absent',
  crew: null,
  unlock: async () => false,
  lock: () => {},
  loadPhoto: () => Promise.reject(new Error('No photos.')),
});

export function CrewProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<CrewState['status']>('checking');
  const [crew, setCrew] = useState<CrewManifest | null>(null);
  const keyRef = useRef<CryptoKey | null>(null);
  const cache = useRef(new Map<string, Promise<string>>());

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const vault = crypto.subtle ? await fetchVault() : null;
      if (cancelled) return;
      if (!vault) return setStatus('absent');
      const key = await recallKey();
      if (key) {
        try {
          const manifest = await openManifest(key, vault);
          if (cancelled) return;
          keyRef.current = key;
          setCrew(manifest);
          return setStatus('open');
        } catch {
          forgetKey(); // the passcode was changed
        }
      }
      if (!cancelled) setStatus('locked');
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const unlock = useCallback(async (passcode: string) => {
    const vault = await fetchVault();
    if (!vault) throw new Error('Could not reach the photos. Check your connection.');
    const key = await deriveKey(passcode, vault);
    try {
      setCrew(await openManifest(key, vault));
    } catch {
      return false;
    }
    keyRef.current = key;
    await rememberKey(key);
    setStatus('open');
    return true;
  }, []);

  const lock = useCallback(() => {
    forgetKey();
    keyRef.current = null;
    cache.current.clear();
    setCrew(null);
    setStatus('locked');
  }, []);

  const loadPhoto = useCallback((src: string) => {
    const key = keyRef.current;
    if (!key) return Promise.reject(new Error('Locked.'));
    let photo = cache.current.get(src);
    if (!photo) {
      photo = openPhoto(key, src);
      photo.catch(() => cache.current.delete(src)); // so that a failed load can be tried again
      cache.current.set(src, photo);
    }
    return photo;
  }, []);

  const value = useMemo(() => ({ status, crew, unlock, lock, loadPhoto }), [status, crew, unlock, lock, loadPhoto]);
  return <CrewContext.Provider value={value}>{children}</CrewContext.Provider>;
}

export const useCrew = () => useContext(CrewContext);

export function useCrewMember(id: AvatarId | undefined): CrewMember | undefined {
  const { crew } = useCrew();
  return id?.startsWith('crew_') ? crew?.members.find((m) => m.id === id) : undefined;
}

/** Decrypts a friend photo when it is about to scroll into view. */
export function CrewImage({
  photo,
  eager = false,
  className = '',
  alt = photo.alt,
  style,
}: {
  photo: CrewPhoto;
  eager?: boolean;
  className?: string;
  alt?: string;
  style?: React.CSSProperties;
}) {
  const { loadPhoto } = useCrew();
  const ref = useRef<HTMLImageElement | null>(null);
  const [near, setNear] = useState(eager);
  const [url, setUrl] = useState<string>();

  useEffect(() => {
    if (near || !ref.current) return;
    if (!('IntersectionObserver' in window)) return setNear(true);
    const io = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && setNear(true), {
      rootMargin: '600px',
    });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [near]);

  useEffect(() => {
    if (!near) return;
    let cancelled = false;
    loadPhoto(photo.src)
      .then((next) => !cancelled && setUrl(next))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [near, photo.src, loadPhoto]);

  return (
    <img
      ref={ref}
      src={url ?? 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='}
      alt={alt}
      width={photo.w}
      height={photo.h}
      draggable={false}
      data-ready={url ? '' : undefined}
      className={className}
      style={style}
    />
  );
}
