// Runs the real VS Code (its web build) with the extension installed, in a temp
// folder and without opening anything on screen. The first run downloads the
// VS Code server into dist/vscode-web.
import { spawn, execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = join(dirname(fileURLToPath(import.meta.url)), '..');
export const ITEM = '[id="frank9615.rename-window.renameWindow.name"]';

const freePort = () =>
  new Promise((resolve) => {
    const probe = createServer().listen(0, '127.0.0.1', () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });

export async function start() {
  const temp = mkdtempSync(join(tmpdir(), 'rename-window-'));
  const extension = join(temp, 'server/extensions/frank9615.rename-window-1.0.0');
  mkdirSync(extension, { recursive: true });
  for (const file of ['package.json', 'src']) cpSync(join(root, file), join(extension, file), { recursive: true });

  // VSCODE_COMMIT tests another version; the default is the one installed here.
  const commit = process.env.VSCODE_COMMIT ?? execFileSync('code', ['--version'], { encoding: 'utf8' }).split('\n')[1];
  const port = await freePort();
  const server = spawn('code', [
    'serve-web', '--host', '127.0.0.1', '--port', String(port), '--without-connection-token',
    '--accept-server-license-terms', '--disable-telemetry', '--commit-id', commit,
    '--server-data-dir', join(temp, 'server'), '--cli-data-dir', join(root, 'dist/vscode-web', commit),
  ], { detached: true, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, HOME: temp } });
  let log = '';
  for (const stream of [server.stdout, server.stderr]) stream.on('data', (chunk) => (log += chunk));

  const url = `http://127.0.0.1:${port}/`;
  const stop = async () => {
    try { process.kill(-server.pid); } catch {}
    await new Promise((r) => setTimeout(r, 1000));
    rmSync(temp, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 });
  };
  const deadline = Date.now() + 180_000;
  while (!(await fetch(url).then((r) => r.ok, () => false))) {
    if (Date.now() > deadline) {
      await stop();
      throw new Error(`VS Code did not start\n${log.slice(-1500)}`);
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  return { url, temp, stop, log: () => log };
}
