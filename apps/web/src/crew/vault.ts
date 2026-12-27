import type { AvatarId } from '@lisko/shared';

export interface CrewPhoto {
  src: string;
  w: number;
  h: number;
  alt: string;
  caption?: string;
  /** Lines shown one by one when someone keeps tapping this photo. */
  pokes?: string[];
}

export interface CrewMember {
  id: AvatarId;
  name: string;
  color: string;
  /** Shouted when they walk in. */
  word: string;
  line: string;
  cut: CrewPhoto;
  avatar: CrewPhoto;
  photos: CrewPhoto[];
}

export interface CrewManifest {
  members: CrewMember[];
  memories: CrewPhoto[];
}

interface VaultFile {
  v: 1;
  iterations: number;
  salt: string;
  manifest: string;
}

/** Starts with lisko_ so that clearing browser data in Preferences removes it too. */
export const CREW_KEY_STORAGE = 'lisko_crew_key_v1';

const fromBase64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const toBase64 = (b: Uint8Array) => btoa(String.fromCharCode(...b));

/** Must match scripts/crew/pack.mjs. */
export function normalizePasscode(input: string): string {
  return input.trim().toLowerCase().replace(/[\s-]+/g, '-');
}

export async function fetchVault(): Promise<VaultFile | null> {
  try {
    const res = await fetch('/crew/vault.json');
    // A missing file comes back as index.html from the single-page fallback.
    if (!res.ok || !(res.headers.get('content-type') ?? '').includes('json')) return null;
    const vault = (await res.json()) as VaultFile;
    return vault.v === 1 ? vault : null;
  } catch {
    return null;
  }
}

export async function deriveKey(passcode: string, vault: Pick<VaultFile, 'salt' | 'iterations'>): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(normalizePasscode(passcode)), 'PBKDF2', false, [
    'deriveKey',
  ]);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt: fromBase64(vault.salt), iterations: vault.iterations },
    base,
    { name: 'AES-GCM', length: 256 },
    true,
    ['decrypt']
  );
}

/** Throws when the key is wrong or the file was changed. */
export async function openSealed(key: CryptoKey, sealed: Uint8Array, name: string): Promise<ArrayBuffer> {
  return crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: sealed.slice(0, 12), additionalData: new TextEncoder().encode(name) },
    key,
    sealed.slice(12)
  );
}

export async function openManifest(key: CryptoKey, vault: Pick<VaultFile, 'manifest'>): Promise<CrewManifest> {
  const bytes = await openSealed(key, fromBase64(vault.manifest), 'manifest');
  return JSON.parse(new TextDecoder().decode(bytes)) as CrewManifest;
}

/** Returns a data: address because the site's security policy already allows those for images. */
export async function openPhoto(key: CryptoKey, name: string): Promise<string> {
  const res = await fetch(`/crew/${name}`);
  if (!res.ok) throw new Error('Photo not found.');
  const bytes = await openSealed(key, new Uint8Array(await res.arrayBuffer()), name);
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error('Could not read the photo.'));
    reader.readAsDataURL(new Blob([bytes], { type: 'image/webp' }));
  });
}

export async function rememberKey(key: CryptoKey): Promise<void> {
  try {
    localStorage.setItem(CREW_KEY_STORAGE, toBase64(new Uint8Array(await crypto.subtle.exportKey('raw', key))));
  } catch {}
}

export async function recallKey(): Promise<CryptoKey | null> {
  try {
    const saved = localStorage.getItem(CREW_KEY_STORAGE);
    return saved ? await crypto.subtle.importKey('raw', fromBase64(saved), 'AES-GCM', true, ['decrypt']) : null;
  } catch {
    return null;
  }
}

export function forgetKey(): void {
  try {
    localStorage.removeItem(CREW_KEY_STORAGE);
  } catch {}
}
