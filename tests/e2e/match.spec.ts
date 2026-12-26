import { expect, test } from '@playwright/test';

test('2-player smoke flow: create, join by 6-letter code, start, bid, play trick, reload reconnect', async ({ browser }) => {
  const ctxHost = await browser.newContext();
  const ctxGuest = await browser.newContext();
  const host = await ctxHost.newPage();
  const guest = await ctxGuest.newPage();

  // Host creates room
  await host.goto('/');
  await host.getByRole('button', { name: /PLAY LISKO/i }).click();
  await host.getByRole('button', { name: /Create Room/i }).click();
  await host.getByPlaceholder('New player').fill('Alice');
  await host.getByRole('button', { name: 'Confirm' }).click();

  await expect(host.getByRole('heading', { name: 'Private Room' })).toBeVisible();
  const roomUrl = host.url();
  const match = roomUrl.match(/\/room\/([A-Z]{6})$/);
  expect(match).not.toBeNull();
  const roomCode = match![1]!;

  // Guest joins via 6-letter code entry screen
  await guest.goto('/');
  await guest.getByRole('button', { name: /PLAY LISKO/i }).click();
  await guest.getByRole('button', { name: /Join Room/i }).click();
  await guest.getByLabel('6-letter room code').fill(roomCode);
  await guest.getByRole('button', { name: /Join Room/i }).click();
  await guest.getByPlaceholder('New player').fill('Bob');
  await guest.getByRole('button', { name: 'Confirm' }).click();

  await expect(guest.getByRole('heading', { name: 'Private Room' })).toBeVisible();
  await expect(host.getByText('Bob', { exact: true })).toBeVisible();

  // Host starts game
  await host.getByRole('button', { name: 'START GAME' }).click();
  await expect(host.getByText('Your turn — guess exact tricks')).toBeVisible();
  await expect(guest.getByText(/Waiting for Alice to guess/i)).toBeVisible();

  // Round 1: both bid 0
  await host.getByRole('button', { name: '0', exact: true }).click();
  await expect(guest.getByText('Your turn — guess exact tricks')).toBeVisible();
  await guest.getByRole('button', { name: '0', exact: true }).click();

  // Both play their 1 card (skip the "Special cards" info button inside "Your Hand")
  await expect(host.getByText('Your turn to play a card')).toBeVisible();
  await host.locator('section:has-text("Your Hand") button:not(:has-text("Special cards"))').first().click();
  await expect(guest.getByText('Your turn to play a card')).toBeVisible();
  await guest.locator('section:has-text("Your Hand") button:not(:has-text("Special cards"))').first().click();

  // Wait for 1.5s TRICK_RESOLUTION hold -> ROUND_SCORING overlay
  await expect(host.getByRole('button', { name: 'Start Round 2' })).toBeVisible({ timeout: 5000 });
  await expect(guest.getByText(/Waiting for host to start Round 2/i)).toBeVisible({ timeout: 5000 });

  // Reload guest and confirm seamless reconnect hydration (no home screen flash back)
  await guest.reload();
  await expect(guest.getByText(/Waiting for host to start Round 2/i)).toBeVisible({ timeout: 10000 });

  // Start Round 2, then have guest explicitly leave mid-game and rejoin the exact same seat
  await host.getByRole('button', { name: 'Start Round 2' }).click();
  await expect(guest.getByText(/Round 2\s*\/\s*10/i)).toBeVisible({ timeout: 5000 });

  await guest.getByRole('button', { name: 'Room Menu' }).click();
  await guest.getByRole('button', { name: 'Leave room' }).click();
  await guest.getByRole('alertdialog').getByRole('button', { name: 'Leave Room' }).click();
  await expect(guest.getByRole('button', { name: /PLAY LISKO/i })).toBeVisible();

  await guest.getByRole('button', { name: /PLAY LISKO/i }).click();
  await guest.getByRole('button', { name: /Join Room/i }).click();
  await guest.getByLabel('6-letter room code').fill(roomCode);
  await guest.getByRole('button', { name: /Join Room/i }).click();
  await expect(guest.getByText(/Round 2\s*\/\s*10/i)).toBeVisible({ timeout: 10000 });

  // Creating a brand-new room as host skips the name prompt once a name was already entered
  await host.getByRole('button', { name: 'Room Menu' }).click();
  await host.getByRole('button', { name: 'Leave room' }).click();
  await host.getByRole('alertdialog').getByRole('button', { name: 'Leave Room' }).click();
  await expect(host.getByRole('button', { name: /PLAY LISKO/i })).toBeVisible();
  await host.getByRole('button', { name: /PLAY LISKO/i }).click();
  await host.getByRole('button', { name: /Create Room/i }).click();
  await expect(host.getByRole('heading', { name: 'Private Room' })).toBeVisible({ timeout: 10000 });
  await expect(host.getByText('Alice', { exact: true })).toBeVisible();

  await ctxHost.close();
  await ctxGuest.close();
});
