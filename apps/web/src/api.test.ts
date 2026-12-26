import { describe, expect, it } from 'vitest';
import { readApiJson, SERVER_UNREACHABLE_MESSAGE } from './api';

describe('readApiJson', () => {
  it('returns parsed JSON, including API error bodies', async () => {
    const res = new Response(JSON.stringify({ message: 'Room is full.' }), { status: 409 });
    await expect(readApiJson(res)).resolves.toEqual({ message: 'Room is full.' });
  });

  it('reports an unreachable server when the host answers with a non-JSON page', async () => {
    const res = new Response('The page could not be found\n\nNOT_FOUND', { status: 404 });
    await expect(readApiJson(res)).rejects.toThrow(SERVER_UNREACHABLE_MESSAGE);
  });
});
