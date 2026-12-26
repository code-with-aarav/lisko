export const SERVER_UNREACHABLE_MESSAGE = 'Game server is not reachable. Please try again in a minute.';

/**
 * Reads a JSON API response. A static host or proxy without the game server behind it
 * answers with HTML/plain text, which must not surface as a raw JSON parse error.
 */
export async function readApiJson<T>(res: Response): Promise<T> {
  try {
    return (await res.json()) as T;
  } catch {
    throw new Error(SERVER_UNREACHABLE_MESSAGE);
  }
}
