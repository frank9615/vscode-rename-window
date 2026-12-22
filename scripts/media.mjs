// Regenerates the pictures in media/ from the real VS Code. Needs ffmpeg for the GIF.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { ITEM, root, start } from '../test/vscode-web.mjs';

const media = join(root, 'media');
const frames = join(root, 'dist/frames');
for (const folder of [media, frames]) mkdirSync(folder, { recursive: true });
const WIDTH = 960;
const HEIGHT = 500;
const PAD = 28;
const ACCENT = '#ffb224';
const FONT = '-apple-system, "Segoe UI", system-ui, sans-serif';

const browser = await chromium.launch({ headless: true });

async function render(name, html, width, height) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2 });
  await page.setContent(`<style>*{box-sizing:border-box}body{margin:0;font-family:${FONT}}</style>${html}`);
  await page.screenshot({ path: join(media, name) });
  await page.close();
}

async function beforeAfter() {
  const icon = '<svg width="15" height="13" viewBox="0 0 15 13"><rect x=".7" y=".7" width="13.6" height="11.6" rx="2.4" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M3 3.4h1M5.2 3.4h1M7.4 3.4h1" stroke="currentColor" stroke-width="1.2"/></svg>';
  const menu = (names) => `<div class="menu">${names.map((n, i) => `<div class="row"><span>${i === 3 ? '✓' : ''}</span>${icon}${n}</div>`).join('')}<hr><div class="row last">New Window</div></div>`;
  await render('before-after.png', `<style>
    main{width:1200px;height:384px;background:#14161b;font-weight:500;font-size:21px;color:#1c1c1e;display:grid;grid-template-columns:1fr 1fr;gap:60px;padding:30px 70px}
    h2{margin:0 0 14px;font-size:20px;font-weight:600;color:#9aa1b0}.after h2{color:${ACCENT}}
    .menu{background:#d3d5da;border-radius:15px;padding:10px 12px}.row{display:flex;align-items:center;gap:11px;height:39px;padding:0 10px}
    .row span{width:16px}.last{padding-left:37px}hr{border:0;border-top:1px solid #aeb1b8;margin:7px 10px}</style>
    <main><div><h2>Before</h2>${menu(['my-app', 'docs', 'Visual Studio Code', 'Visual Studio Code', 'Visual Studio Code'])}</div>
    <div class="after"><h2>After</h2>${menu(['my-app', 'docs', 'API server', 'Client emails', 'Release notes'])}</div></main>`, 1200, 384);
}

// A screenshot with everything dimmed except the targets, each with a ring, an arrow and a label.
async function annotate(name, shot, marks, lens) {
  const src = `data:image/png;base64,${shot.toString('base64')}`;
  const boxes = marks.map(({ box, grow = 5 }) => ({ x: box.x - grow, y: box.y - grow, w: box.width + grow * 2, h: box.height + grow * 2 }));
  const holes = boxes.map((b) => `<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="8" fill="black"/>`).join('');
  const rings = boxes.map((b) => `<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="8" fill="none" stroke="${ACCENT}" stroke-width="3"/>`).join('');
  const arrows = marks.map(({ arrow }) => arrow ? `<path d="${arrow}" fill="none" stroke="${ACCENT}" stroke-width="3.5" stroke-linecap="round" marker-end="url(#tip)"/>` : '').join('');
  const labels = marks.map(({ label, at, step }) => label ? `<div class="label" style="left:${at[0]}px;top:${at[1]}px">${step ? `<i>${step}</i>` : ''}${label}</div>` : '').join('');
  const zoom = lens ? `<div class="lens" style="left:${lens.at[0]}px;top:${lens.at[1]}px;width:${lens.size}px;height:${lens.size}px;background:url(${src}) ${lens.size / 2 - lens.center[0] * lens.scale}px ${lens.size / 2 - lens.center[1] * lens.scale}px / ${WIDTH * lens.scale}px auto"></div>` : '';
  await render(name, `<style>
    main{width:${WIDTH + PAD * 2}px;height:${HEIGHT + PAD * 2}px;background:#2a2e37;padding:${PAD}px}
    section{position:relative;width:${WIDTH}px;height:${HEIGHT}px;border-radius:11px;overflow:hidden;box-shadow:0 8px 26px #0007}
    img,svg{position:absolute;inset:0;width:${WIDTH}px;height:${HEIGHT}px}
    .label{position:absolute;display:flex;align-items:center;gap:11px;background:${ACCENT};color:#17181b;font-weight:650;font-size:21px;padding:9px 17px 9px 11px;border-radius:12px;white-space:nowrap}
    .label:not(:has(i)){padding-left:17px}
    .label i{font-style:normal;font-size:18px;background:#17181b;color:${ACCENT};width:29px;height:29px;border-radius:50%;display:grid;place-items:center}
    .label kbd{font:inherit;font-size:18px;background:#17181b;color:#fff;border-radius:6px;padding:2px 9px;margin:0 -3px}
    .lens{position:absolute;border-radius:50%;border:4px solid ${ACCENT};background-repeat:no-repeat!important}</style>
    <main><section><img src="${src}"><svg viewBox="0 0 ${WIDTH} ${HEIGHT}"><defs>
    <mask id="m"><rect width="100%" height="100%" fill="white"/>${holes}</mask>
    <marker id="tip" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M1 1 8 5 1 9" fill="none" stroke="${ACCENT}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></marker></defs>
    <rect width="100%" height="100%" fill="#000" opacity=".32" mask="url(#m)"/>${rings}${arrows}</svg>${zoom}${labels}</section></main>`, WIDTH + PAD * 2, HEIGHT + PAD * 2);
}

const code = await start();
try {
  const page = await (await browser.newContext({ viewport: { width: WIDTH, height: HEIGHT }, deviceScaleFactor: 2 })).newPage();
  const input = page.locator('.quick-input-widget input[type="text"]');
  const box = (selector) => page.locator(selector).first().boundingBox();
  const run = async (command) => {
    await page.keyboard.press('F1');
    await input.waitFor();
    await input.fill('>' + command);
    await page.waitForTimeout(700);
    await input.press('Enter');
    await page.waitForTimeout(700);
  };
  await page.goto(code.url + '?ew=true');
  await page.locator(ITEM).waitFor({ timeout: 60_000 });
  await page.waitForTimeout(4000);
  await run('Preferences: Toggle between Light/Dark Themes');
  await run('View: Close All Editors');
  if (await page.locator('.part.auxiliarybar').isVisible()) await run('View: Toggle Secondary Side Bar Visibility');
  await page.mouse.move(480, 330);
  await page.waitForTimeout(800);

  const list = [];
  const frame = async (seconds) => {
    const file = join(frames, `${String(list.length).padStart(3, '0')}.png`);
    const shot = await page.screenshot({ path: file });
    list.push(`file '${file}'\nduration ${seconds}`);
    return shot;
  };

  const tag = await box(ITEM);
  const center = [tag.x + tag.width / 2, tag.y + tag.height / 2];
  await annotate('step-1.png', await frame(1.4), [
    { box: tag, grow: 3, step: 1, label: 'Click the tag, bottom left', at: [346, 298], arrow: `M ${214} ${388} Q 150 440 ${tag.x + tag.width + 12} ${center[1] - 12}` },
  ], { at: [190, 250], size: 140, scale: 4, center });

  await page.keyboard.press('Control+Meta+n');
  await input.waitFor();
  await page.waitForTimeout(500);
  await frame(0.8);
  for (const letter of 'API server') {
    await input.pressSequentially(letter);
    await frame(0.09);
  }
  const field = await box('.quick-input-widget');
  await annotate('step-2.png', await frame(0.5), [
    { box: field, grow: 3, step: 2, label: 'Type a name and press <kbd>Enter</kbd>', at: [300, 215], arrow: `M 480 208 Q 490 160 480 ${field.y + field.height + 15}` },
  ]);

  await input.press('Enter');
  await page.waitForFunction(() => document.title === 'API server');
  await page.waitForTimeout(600);
  // The box around the title has a different class from one version to the next.
  const title = await page.locator('.part.titlebar').getByText('API server').filter({ visible: true }).last().evaluate((el) => {
    while (el.getBoundingClientRect().width < 300) el = el.parentElement;
    const { x, y, width, height } = el.getBoundingClientRect();
    return { x, y, width, height };
  });
  const named = await box(ITEM);
  await annotate('step-3.png', await frame(2.8), [
    { box: title, grow: 3, step: 3, label: 'Done: the window has a name', at: [310, 150], arrow: `M 480 143 Q 490 90 480 ${title.y + title.height + 14}` },
    { box: named, grow: 3, label: 'Click here to change it', at: [175, 370], arrow: `M 168 398 Q 90 405 ${named.x + named.width / 2} ${named.y - 14}` },
  ]);

  await page.keyboard.press('F1');
  await input.fill('>rename this window');
  await page.waitForTimeout(900);
  const row = await box('.quick-input-list .monaco-list-row');
  await annotate('command-palette.png', await page.screenshot(), [
    { box: row, grow: 2, label: 'Or run it from the Command Palette', at: [285, 230], arrow: `M 480 223 Q 490 170 480 ${row.y + row.height + 14}` },
  ]);

  list.push(list.at(-1).split('\n')[0]);
  writeFileSync(join(frames, 'list.txt'), list.join('\n'));
  await beforeAfter();
} finally {
  await browser.close();
  await code.stop();
}
execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', join(frames, 'list.txt'), '-vf',
  'fps=12,scale=1200:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=160[p];[b][p]paletteuse=dither=none', join(media, 'demo.gif')]);
