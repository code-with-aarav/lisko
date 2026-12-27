import { expect, test } from '@playwright/test';

test('2-player smoke flow: create, join by 6-letter code, start, bid, play trick, reload reconnect', async ({ browser }) => {
  const ctxHost = await browser.newContext();
  const ctxGuest = await browser.newContext();
  const host = await ctxHost.newPage();
  const guest = await ctxGuest.newPage();

  // Host creates room
  await host.goto('/');
  // The door: a wrong password stays out, and anyone can skip it to play.
  await host.getByLabel('Password').fill('not the password');
  await host.getByRole('button', { name: 'Let me in' }).click();
  await expect(host.getByRole('alert')).toHaveText(/Nope/);
  await host.getByRole('button', { name: 'Just here to play' }).click();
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
  await guest.getByRole('button', { name: 'Just here to play' }).click();
  await guest.getByRole('button', { name: /PLAY LISKO/i }).click();
  await guest.getByRole('button', { name: /Join Room/i }).click();
  await guest.getByLabel('6-letter room code').fill(roomCode);
  await guest.getByRole('button', { name: /Join Room/i }).click();
  await guest.getByPlaceholder('New player').fill('Bob');
  await guest.getByRole('button', { name: 'Confirm' }).click();

  await expect(guest.getByRole('heading', { name: 'Private Room' })).toBeVisible();
  await expect(host.getByText('Bob', { exact: true })).toBeVisible();

  // AC-020: leaving the lobby frees the seat, and the player can join again
  await guest.getByRole('button', { name: 'Room Menu' }).click();
  await guest.getByRole('button', { name: 'Leave room', exact: true }).click();
  await guest.getByRole('alertdialog').getByRole('button', { name: 'Leave Room' }).click();
  await expect(host.getByText('Bob', { exact: true })).toBeHidden();
  await expect(guest.getByText(/Your seat in room/)).toBeHidden();
  await guest.goto(`/room/${roomCode}`); // name is remembered, so there is no prompt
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

  // AC-019: guest leaves mid-match and reclaims the same seat from the home page
  const hand = guest.locator('section:has-text("Your Hand") button:not(:has-text("Special cards"))');
  const leave = async () => {
    await guest.getByRole('button', { name: 'Room Menu' }).click();
    await guest.getByRole('button', { name: 'Leave room', exact: true }).click();
    await guest.getByRole('alertdialog').getByRole('button', { name: 'Leave Room' }).click();
  };
  await host.getByRole('button', { name: 'Start Round 2' }).click();
  await expect(guest.getByRole('button', { name: 'Start Round 2' })).toBeHidden();
  await expect(hand).toHaveCount(2);
  const handBefore = await hand.allInnerTexts();
  await leave();
  await expect(guest.getByText(/Your seat in room/)).toBeVisible();
  await guest.getByRole('button', { name: 'Rejoin Game' }).click();
  await expect(hand).toHaveCount(2);
  expect(await hand.allInnerTexts()).toEqual(handBefore);

  // ...and by entering the room code again, with no name prompt
  await leave();
  await guest.getByRole('button', { name: /PLAY LISKO/i }).click();
  await guest.getByRole('button', { name: /Join Room/i }).click();
  await guest.getByLabel('6-letter room code').fill(roomCode);
  await guest.getByRole('button', { name: /Join Room/i }).click();
  await expect(hand).toHaveCount(2);
  expect(await hand.allInnerTexts()).toEqual(handBefore);
  await expect(host.getByTitle('Disconnected')).toHaveCount(0);

  // ...and by opening the room link
  await leave();
  await guest.goto(`/room/${roomCode}`);
  await expect(hand).toHaveCount(2);
  expect(await hand.allInnerTexts()).toEqual(handBefore);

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
