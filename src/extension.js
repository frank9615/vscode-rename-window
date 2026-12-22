const vscode = require('vscode');

// `window.title` applies to every window, so the name can't live there.
// Instead we add a variable to the title and back it with a context key,
// which has a separate value in each window.
const VARIABLE = 'windowName';
const CONTEXT = 'renameWindow.name';
const STATE = 'name';
const MAX_LENGTH = 60;

const clean = (text) => (text ?? '').replace(/\s+/g, ' ').trim().slice(0, MAX_LENGTH).trim();

async function activate(context) {
  const { commands, window, workspace } = vscode;
  const status = window.createStatusBarItem('renameWindow.name', vscode.StatusBarAlignment.Left, 1000);
  status.name = 'Window name';
  status.command = 'renameWindow.rename';

  const current = () => context.workspaceState.get(STATE, '');

  async function show() {
    const name = current();
    status.text = name ? `$(tag) ${name}` : '$(tag)';
    status.tooltip = name ? 'Rename this window' : 'Name this window';
    status.show();
    await commands.executeCommand('setContext', CONTEXT, name);
  }

  async function save(name) {
    await context.workspaceState.update(STATE, name || undefined);
    await show();
    if (name && !workspace.getConfiguration('window').get('title', '').includes(`\${${VARIABLE}}`)) {
      window.showWarningMessage(
        `Name saved, but your own "window.title" setting is hiding it. Add \${${VARIABLE}} to it.`
      );
    }
  }

  async function rename() {
    const typed = await window.showInputBox({
      title: 'Rename this window',
      placeHolder: 'API server',
      prompt: 'Leave it empty to clear the name.',
      value: current(),
    });
    if (typed !== undefined) await save(clean(typed)); // undefined means Esc
  }

  context.subscriptions.push(
    status,
    commands.registerCommand('renameWindow.rename', rename),
    commands.registerCommand('renameWindow.clear', () => save(''))
  );

  await commands.executeCommand('registerWindowTitleVariable', VARIABLE, CONTEXT);
  await show();
}

module.exports = { activate, clean };
