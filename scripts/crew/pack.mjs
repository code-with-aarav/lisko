#!/usr/bin/env node
/**
 * Encrypts crew-private/ (friend names, lines and photos) into apps/web/public/crew/.
 *
 *   CREW_PASSCODE="the-group-passcode" pnpm crew:pack
 *
 * The passcode is never written to disk. Anyone who has it can open the photos, so use a long one:
 * the encrypted files are public and can be guessed at offline.
 */
import { createCipheriv, pbkdf2Sync, randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ITERATIONS = 600_000;
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const source = resolve(process.env.CREW_SOURCE ?? join(root, 'crew-private'));
const target = resolve(process.env.CREW_TARGET ?? join(root, 'apps/web/public/crew'));

/** Must match normalizePasscode in apps/web/src/crew/vault.ts. */
const passcode = (process.env.CREW_PASSCODE ?? '').trim().toLowerCase().replace(/[\s-]+/g, '-');
if (passcode.length < 16) {
  console.error('Set CREW_PASSCODE to at least 16 characters, for example five random words.');
  process.exit(1);
}
if (!existsSync(join(source, 'crew.json'))) {
  console.error(`No crew.json in ${source}.`);
  process.exit(1);
}

const salt = randomBytes(16);
const key = pbkdf2Sync(passcode, salt, ITERATIONS, 32, 'sha256');

/** iv + ciphertext + tag, the layout WebCrypto's AES-GCM expects after the iv. */
function seal(bytes, name) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(Buffer.from(name));
  return Buffer.concat([iv, cipher.update(bytes), cipher.final(), cipher.getAuthTag()]);
}

const crew = JSON.parse(readFileSync(join(source, 'crew.json'), 'utf8'));
rmSync(target, { recursive: true, force: true });
mkdirSync(target, { recursive: true });

let count = 0;
function pack({ file, ...photo }) {
  const name = `${randomBytes(6).toString('hex')}.bin`;
  writeFileSync(join(target, name), seal(readFileSync(join(source, 'photos', file)), name));
  count += 1;
  return { ...photo, src: name };
}

const manifest = {
  members: crew.members.map((m) => ({ ...m, cut: pack(m.cut), avatar: pack(m.avatar), photos: m.photos.map(pack) })),
  memories: crew.memories.map(pack),
};
writeFileSync(
  join(target, 'vault.json'),
  JSON.stringify({
    v: 1,
    iterations: ITERATIONS,
    salt: salt.toString('base64'),
    manifest: seal(Buffer.from(JSON.stringify(manifest)), 'manifest').toString('base64'),
  })
);
console.log(`Packed ${crew.members.length} friends, ${crew.memories.length} memories and ${count} photos.`);
