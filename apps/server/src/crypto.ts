import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import type { Rng } from '@lisko/game-engine';

const scryptAsync = promisify(scrypt);

const ROOM_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export function createCryptoRng(): Rng {
  return {
    nextInt(maxExclusive: number): number {
      if (maxExclusive <= 0) return 0;
      return randomInt(0, maxExclusive);
    },
  };
}

export function generateRoomCode(existing: Set<string>): string {
  for (let attempt = 0; attempt < 1000; attempt++) {
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += ROOM_ALPHABET[randomInt(0, ROOM_ALPHABET.length)]!;
    }
    if (!existing.has(code)) return code;
  }
  throw new Error('Could not generate a unique 6-letter room code.');
}

export function generateToken(bytes = 24): string {
  return randomBytes(bytes).toString('hex');
}

export function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

export async function hashPasscode(passcode: string): Promise<string> {
  const salt = randomBytes(16).toString('hex');
  const derived = (await scryptAsync(passcode, salt, 32)) as Buffer;
  return `${salt}:${derived.toString('hex')}`;
}

export async function verifyPasscode(passcode: string, stored: string): Promise<boolean> {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts as [string, string];
  const expected = Buffer.from(expectedHex, 'hex');
  if (expected.length !== 32) return false;
  const actual = (await scryptAsync(passcode, salt, 32)) as Buffer;
  if (actual.length !== expected.length) return false;
  return timingSafeEqual(actual, expected);
}
