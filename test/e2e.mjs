// Two real windows side by side, one empty and one with a folder: each must keep its own name.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { ITEM, root, start } from './vscode-web.mjs';

const code = await start();
mkdirSync(join(code.temp, 'my-app'));
const windows = [
  { query: 'ew=true', before: 'Visual Studio Code', first: 'Notes', second: 'API server', after: 'API server' },
  { query: `folder=${join(code.temp, 'my-app')}`, before: 'my-app', first: 'Two', second: 'Client', after: 'Client — my-app' },
];

// The Welcome tab opens whenever it likes and ends up in the title: ignore it.
const titleOf = async (page) =>
  (await page.title()).split(' — ').filter((part) => !/^(Welcome$|Walkthrough:)/.test(part)).join(' — ') || 'Visual Studio Code';
const titleIs = async (page, expected) => {
  const deadline = Date.now() + 10_000;
  while ((await titleOf(page)) !== expected && Date.now() < deadline) await page.waitForTimeout(100);
  assert.equal(await titleOf(page), expected);
};
const type = async (page, name) => {
  const input = page.locator('.quick-input-widget input[type="text"]');
  await input.waitFor();
  await input.fill(name);
  await input.press('Enter');
};

let browser;
try {
  browser = await chromium.launch({ headless: true });
  await Promise.all(windows.map(async (w) => {
    const page = (w.page = await (await browser.newContext()).newPage());
    await page.goto(code.url + '?' + w.query);
    await page.locator(ITEM).waitFor({ timeout: 60_000 });
    if (w.query.startsWith('folder')) {
      await page.getByRole('button', { name: /^Yes, I trust/ }).click({ timeout: 5_000 }).catch(() => {});
    }
    await titleIs(page, w.before);
    await page.locator(ITEM).click();
    await type(page, w.first);
    await titleIs(page, w.after.replace(w.second, w.first));
    await page.keyboard.press(process.platform === 'darwin' ? 'Control+Meta+n' : 'Control+Alt+Shift+n');
    await type(page, w.second);
    await titleIs(page, w.after);
  }));
  for (const w of windows) assert.equal(await titleOf(w.page), w.after);

  await windows[0].page.waitForTimeout(6000); // the web build writes its state every 5 seconds
  await Promise.all(windows.map(async (w) => {
    await w.page.reload();
    await w.page.locator(ITEM).waitFor({ timeout: 60_000 });
    await titleIs(w.page, w.after);
    await w.page.locator(ITEM).click();
    await type(w.page, '');
    await titleIs(w.page, w.before);
    console.log(`ok  ${w.before} -> ${w.after} -> reload -> cleared`);
  }));
} catch (error) {
  console.error(code.log().slice(-1500));
  await Promise.all(windows.map((w, i) => w.page?.screenshot({ path: join(root, `dist/failed-${i}.png`) })));
  throw error;
} finally {
  await browser?.close();
  await code.stop();
}
