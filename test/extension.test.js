const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');
const manifest = require('../package.json');

function load({ saved = {}, title = manifest.contributes.configurationDefaults['window.title'] } = {}) {
  const world = { registered: {}, calls: [], warnings: [], status: { show() {} }, answer: undefined, saved };
  const vscode = {
    StatusBarAlignment: { Left: 1 },
    commands: {
      registerCommand: (id, run) => ((world.registered[id] = run), { dispose() {} }),
      executeCommand: async (...args) => void world.calls.push(args),
    },
    window: {
      createStatusBarItem: () => world.status,
      showInputBox: async (options) => ((world.asked = options), world.answer),
      showWarningMessage: (text) => world.warnings.push(text),
    },
    workspace: { getConfiguration: () => ({ get: () => title }) },
  };
  const original = Module._load;
  Module._load = (id, ...rest) => (id === 'vscode' ? vscode : original(id, ...rest));
  delete require.cache[require.resolve('../src/extension.js')];
  const extension = require('../src/extension.js');
  Module._load = original;

  const workspaceState = {
    get: (key, fallback) => world.saved[key] ?? fallback,
    update: async (key, value) => void (world.saved[key] = value),
  };
  world.start = () => extension.activate({ workspaceState, subscriptions: [] });
  world.shown = () => world.calls.filter(([id]) => id === 'setContext').at(-1)[2];
  world.clean = extension.clean;
  return world;
}

test('every command in the manifest is registered', async () => {
  const w = load();
  await w.start();
  assert.deepEqual(Object.keys(w.registered).sort(), manifest.contributes.commands.map((c) => c.command).sort());
});

test('renames, prefills the current name, clears it when empty', async () => {
  const w = load();
  await w.start();
  assert.equal(w.shown(), '');
  w.answer = '  API \n server ';
  await w.registered['renameWindow.rename']();
  assert.equal(w.shown(), 'API server');
  assert.equal(w.status.text, '$(tag) API server');
  w.answer = '';
  await w.registered['renameWindow.rename']();
  assert.equal(w.asked.value, 'API server');
  assert.equal(w.shown(), '');
  assert.equal(w.saved.name, undefined);
});

test('Esc changes nothing', async () => {
  const w = load({ saved: { name: 'Docs' } });
  await w.start();
  await w.registered['renameWindow.rename']();
  assert.equal(w.shown(), 'Docs');
  assert.equal(w.saved.name, 'Docs');
});

test('a saved name comes back on startup', async () => {
  const w = load({ saved: { name: 'Docs' } });
  await w.start();
  assert.deepEqual(w.calls[0], ['registerWindowTitleVariable', 'windowName', 'renameWindow.name']);
  assert.equal(w.shown(), 'Docs');
});

test('warns when a custom window.title hides the name', async () => {
  const w = load({ title: '${rootName}' });
  await w.start();
  w.answer = 'Docs';
  await w.registered['renameWindow.rename']();
  assert.equal(w.warnings.length, 1);
});

test('long names are cut', () => {
  assert.equal(load().clean('a'.repeat(80)).length, 60);
});
