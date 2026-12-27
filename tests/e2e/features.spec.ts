import { expect, test, type Browser, type Page } from '@playwright/test';

test.use({ actionTimeout: 8_000 });

const shot = (page: Page, name: string) =>
  process.env.SHOTS ? page.screenshot({ path: `${process.env.SHOTS}/${name}.png` }) : Promise.resolve();

async function newPage(browser: Browser, name: string, viewport = { width: 1280, height: 800 }) {
  const ctx = await browser.newContext({ viewport });
  // The password door has its own check in match.spec.ts.
  await ctx.addInitScript(() => sessionStorage.setItem('lisko_door_skipped_v1', '1'));
  const page = await ctx.newPage();
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.goto('/');
  await page.evaluate((n) => localStorage.setItem('lisko_display_name', n), name);
  return { page, errors, close: () => ctx.close() };
}

async function createRoom(page: Page, name: string): Promise<string> {
  await page.getByRole('button', { name: /PLAY LISKO/i }).click();
  await page.getByRole('button', { name: /Create Room/i }).click();
  const prompt = page.getByPlaceholder('New player');
  await expect(prompt.or(page.getByRole('heading', { name: 'Private Room' }))).toBeVisible();
  if (await prompt.isVisible()) {
    await prompt.fill(name);
    await page.getByRole('button', { name: 'Confirm' }).click();
  }
  await expect(page.getByRole('heading', { name: 'Private Room' })).toBeVisible();
  return page.url().match(/\/room\/([A-Z]{6})$/)![1]!;
}

async function joinRoom(page: Page, code: string, name: string) {
  await page.goto(`/room/${code}`);
  const prompt = page.getByPlaceholder('New player');
  await expect(prompt.or(page.getByRole('heading', { name: 'Private Room' }))).toBeVisible();
  if (await prompt.isVisible()) {
    await prompt.fill(name);
    await page.getByRole('button', { name: 'Confirm' }).click();
  }
  await expect(page.getByRole('heading', { name: 'Private Room' })).toBeVisible();
}

test('AC-021..AC-026: table options, spectator, keyboard play, history, bot and mid-match kick', async ({ browser }) => {
  const host = await newPage(browser, 'Alice');
  const guest = await newPage(browser, 'Bob', { width: 390, height: 844 });
  const third = await newPage(browser, 'Cat');
  const watcher = await newPage(browser, 'Dan');
  const h = host.page;
  const g = guest.page;

  const code = await createRoom(h, 'Alice');
  await joinRoom(g, code, 'Bob');
  await joinRoom(third.page, code, 'Cat');

  // Host controls: number of risks, history
  await h.getByRole('checkbox', { name: /^Risk it!/ }).click();
  await expect(h.getByRole('button', { name: 'More risks' })).toBeEnabled();
  await h.getByRole('button', { name: 'More risks' }).click();
  await expect(h.getByLabel('Risks per player')).toHaveText('2');
  await expect(g.getByLabel('Risks per player')).toHaveText('2');
  await expect(g.getByRole('button', { name: 'More risks' })).toBeDisabled();
  await shot(h, '01-lobby-options');
  await shot(g, '02-lobby-phone');

  await h.getByRole('button', { name: 'START GAME' }).click();
  await expect(h.getByText('Your turn — guess exact tricks')).toBeVisible();
  await expect(h.getByRole('timer', { name: 'Game time' })).toBeVisible();

  // A spectator arrives mid-match and sees no hand
  const w = watcher.page;
  await w.getByRole('button', { name: /PLAY LISKO/i }).click();
  await w.getByRole('button', { name: /Join Room/i }).click();
  await w.getByLabel('6-letter room code').fill(code);
  await w.getByRole('button', { name: /Watch it/i }).click();
  await expect(w.getByText('Watching', { exact: true })).toBeVisible();
  await expect(h.getByText(/^Watching: /)).toBeVisible();
  await shot(w, '03-spectator');

  // Keyboard: guess, then choose and play
  await h.keyboard.press('0');
  await expect(g.getByText('Your turn — guess exact tricks')).toBeVisible();
  await shot(g, '04-guess-phone');
  await g.keyboard.press('0');
  await expect(third.page.getByText('Your turn — guess exact tricks')).toBeVisible();
  await third.page.keyboard.press('1');
  await expect(h.getByText('Your turn to play a card')).toBeVisible();

  // Hover to read a card
  await h.locator('section:has-text("Your Hand") [data-card]').first().hover();
  await expect(h.getByRole('tooltip')).toBeVisible();
  await shot(h, '05-card-zoom');
  await h.mouse.move(5, 5);
  await expect(h.getByRole('tooltip')).toBeHidden();

  await h.getByRole('button', { name: 'Calculated.' }).click();
  await expect(g.getByText('Calculated.').first()).toBeVisible();

  // One player leaves: a bot finishes the round for them
  await third.page.getByRole('button', { name: 'Room Menu' }).click();
  await third.page.getByRole('button', { name: 'Leave room', exact: true }).click();
  await expect(third.page.getByText(/A bot plays for you/)).toBeVisible();
  await third.page.getByRole('alertdialog').getByRole('button', { name: 'Leave Room' }).click();
  await expect(h.getByText('BOT', { exact: true })).toBeVisible();

  const play = async (p: Page) => {
    await expect(p.getByText('Your turn to play a card')).toBeVisible();
    await p.keyboard.press('ArrowRight');
    await p.keyboard.press('Enter');
  };
  await play(h);
  await play(g);
  await expect(h.getByRole('button', { name: 'Start Round 2' })).toBeVisible({ timeout: 10_000 });
  await shot(h, '06-round-end');
  await shot(g, '07-round-end-phone');
  await h.getByRole('button', { name: 'Start Round 2' }).click();
  await expect(h.getByRole('button', { name: 'Start Round 2' })).toBeHidden();

  // History of the finished round only
  await h.getByRole('button', { name: 'Room Menu' }).click();
  await h.getByRole('button', { name: 'Card history' }).click();
  await expect(h.getByRole('dialog', { name: 'Card History' }).or(h.getByText('Card History'))).toBeVisible();
  await expect(h.getByRole('button', { name: /^Round 1/ })).toBeVisible();
  await expect(h.getByRole('button', { name: /^Round 2/ })).toHaveCount(0);
  await shot(h, '08-history');
  await h.keyboard.press('Escape');
  const close = h.getByRole('button', { name: 'Close', exact: true });
  if (await close.isVisible()) await close.click();

  // Kick mid-match: round 2 is dealt again for the two who remain
  await h.getByRole('button', { name: 'Kick Cat' }).click();
  await shot(h, '09-kick');
  await h.getByRole('alertdialog').getByRole('button', { name: 'Kick', exact: true }).click();
  await expect(h.locator('[data-seat]')).toHaveCount(2);
  await expect(g.locator('[data-seat]')).toHaveCount(2);
  await h.getByLabel('Sort').selectOption('trump');
  await shot(h, '10-table');
  await shot(g, '11-table-phone');

  for (const p of [host, guest, third, watcher]) {
    // Browsers log a failed-request line for the expected 401 of a signed-out visitor.
    expect(p.errors.filter((e) => !e.includes('401'))).toEqual([]);
    await p.close();
  }
});

test('AC-027, AC-028, AC-032: accounts, clan, leaderboard and install files', async ({ browser }) => {
  const { page, close } = await newPage(browser, 'Eve');
  await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByRole('button', { name: 'Leaderboard' }).first().click();
  await page.getByRole('button', { name: /Sign in to see it/i }).click();
  await expect(page.getByLabel(/Stay signed in/)).toBeChecked();
  await expect(page.getByText('Continue with Google')).toHaveCount(0); // not configured
  await shot(page, '12-login');
  await page.request.post('/api/v1/auth/register', { data: { username: `Eve${Date.now() % 1e6}`, password: 'password123' } });
  await page.goto('/');
  await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByRole('button', { name: 'Leaderboard' }).first().click();
  await page.getByRole('tab', { name: 'Clans' }).click();
  await page.getByLabel('Your clan').fill('Geckos');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByRole('alert')).toHaveCount(0);
  await page.getByRole('tab', { name: 'Players' }).click();
  await expect(page.getByText('No ranked games yet.')).toBeVisible();
  await shot(page, '13-leaderboard');

  const manifest = await page.request.get('/manifest.webmanifest');
  expect(((await manifest.json()) as { display: string }).display).toBe('standalone');
  expect((await page.request.get('/icon-512.png')).headers()['content-type']).toBe('image/png');
  await close();
});

test('AC-033, AC-036: Total Chaos announces a twist, and a phone shows the hand before the chat', async ({ browser }) => {
  const host = await newPage(browser, 'Alice');
  const guest = await newPage(browser, 'Bob', { width: 390, height: 844 });
  const code = await createRoom(host.page, 'Alice');
  await joinRoom(guest.page, code, 'Bob');

  await host.page.getByText('Total Chaos', { exact: true }).click();
  await expect(guest.page.getByRole('checkbox', { name: /^Chaos Rounds/ })).toBeChecked();
  // The reveal only lasts a few seconds, so watch for it before starting.
  await Promise.all([
    guest.page.getByText('Chaos round', { exact: true }).waitFor(),
    host.page.getByRole('button', { name: 'START GAME' }).click(),
  ]);
  await expect(guest.page.getByText(/^(Double Trouble|Upside Down|No Trump)\.$/)).toBeVisible();

  const card = (await guest.page.locator('section:has-text("Your Hand") [data-card]').first().boundingBox())!;
  const chat = (await guest.page.getByPlaceholder(/Type a message/).boundingBox())!;
  expect(card.y + card.height).toBeLessThan(844);
  expect(chat.y).toBeGreaterThan(card.y + card.height);
  expect(await guest.page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);

  // Signed-out visitors get an expected 401, as above.
  expect([...host.errors, ...guest.errors].filter((e) => !e.includes('401'))).toEqual([]);
  await host.close();
  await guest.close();
});
