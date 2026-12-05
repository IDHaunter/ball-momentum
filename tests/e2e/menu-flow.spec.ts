test('main menu title keeps two centered lines with the smiley balanced between the Ms', async ({ page }) => {
  await page.goto('/');

  const title = page.getByRole('heading', { name: 'BALL MOMENTUM' });
  const lines = title.locator('.game-title-line');
  await expect(lines).toHaveCount(2);
  await expect(lines.nth(0)).toHaveText('BALL');
  await expect(title.locator('.game-title-prefix')).toHaveText('M');
  await expect(title.locator('.game-title-suffix')).toHaveText('MENTUM');

  const firstLine = await lines.nth(0).boundingBox();
  const secondLine = await lines.nth(1).boundingBox();
  const prefix = await title.locator('.game-title-prefix').boundingBox();
  const smiley = await title.locator('.game-title-smiley').boundingBox();
  const suffix = await title.locator('.game-title-suffix').boundingBox();
  const panel = await page.locator('.main-menu').boundingBox();

  expect(firstLine).not.toBeNull();
  expect(secondLine).not.toBeNull();
  expect(prefix).not.toBeNull();
  expect(smiley).not.toBeNull();
  expect(suffix).not.toBeNull();
  expect(panel).not.toBeNull();
  expect(Math.abs((firstLine!.x + firstLine!.width / 2) - (secondLine!.x + secondLine!.width / 2))).toBeLessThan(1);
  expect(Math.abs((smiley!.x - (prefix!.x + prefix!.width)) - (suffix!.x - (smiley!.x + smiley!.width)))).toBeLessThan(1.5);
  expect(secondLine!.x).toBeGreaterThanOrEqual(panel!.x);
  expect(secondLine!.x + secondLine!.width).toBeLessThanOrEqual(panel!.x + panel!.width);

  await page.setViewportSize({ width: 320, height: 640 });
  const mobilePanel = await page.locator('.main-menu').boundingBox();
  const mobileSecondLine = await lines.nth(1).boundingBox();
  expect(mobilePanel).not.toBeNull();
  expect(mobileSecondLine).not.toBeNull();
  expect(mobileSecondLine!.x).toBeGreaterThanOrEqual(mobilePanel!.x);
  expect(mobileSecondLine!.x + mobileSecondLine!.width).toBeLessThanOrEqual(mobilePanel!.x + mobilePanel!.width);
});

import { expect, test } from '@playwright/test';

test('settings are accessible from the main menu and return to it', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Settings' }).click();
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Pause' })).toBeHidden();
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(page.getByRole('heading', { name: 'BALL MOMENTUM' })).toBeVisible();
});

test('settings opened during a level return to the pause menu without leaving the level', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Start game' }).click();
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();

  await page.getByRole('button', { name: 'Pause' }).click();
  await expect(page.getByRole('heading', { name: 'Take a breather' })).toBeVisible();
  await page.getByRole('button', { name: 'Settings' }).click();
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Pause' })).toBeHidden();
  await expect(page.getByRole('button', { name: 'Resume' })).toBeHidden();
  await page.getByRole('button', { name: 'Back' }).click();

  await expect(page.getByRole('heading', { name: 'Take a breather' })).toBeVisible();
  await page.getByRole('button', { name: 'Resume' }).click();
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
  await expect(page.getByText('First Momentum')).toBeVisible();
});

test('returning to the main menu requires confirmation and can be cancelled', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Start game' }).click();
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
  await page.getByRole('button', { name: 'Pause' }).click();
  await page.getByRole('button', { name: 'Main menu' }).click();

  await expect(page.getByRole('dialog', { name: 'Leave this level?' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Pause' })).toBeHidden();
  await expect(page.getByRole('button', { name: 'Restart' })).toBeHidden();
  await page.getByRole('button', { name: 'Stay in game' }).click();
  await expect(page.getByRole('heading', { name: 'Take a breather' })).toBeVisible();

  await page.getByRole('button', { name: 'Main menu' }).click();
  await page.getByRole('button', { name: 'Leave level' }).click();
  await expect(page.getByRole('heading', { name: 'BALL MOMENTUM' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Take a breather' })).toBeHidden();
});
