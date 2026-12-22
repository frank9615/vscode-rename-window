<h1 align="center">Rename Window</h1>

<p align="center">Give every VS Code window its own name.</p>

<p align="center">
  <a href="https://github.com/frank9615/vscode-rename-window/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/frank9615/vscode-rename-window"></a>
  <a href="https://github.com/frank9615/vscode-rename-window/blob/main/LICENSE"><img alt="MIT license" src="https://img.shields.io/github/license/frank9615/vscode-rename-window"></a>
</p>

<p align="center">
  <img src="media/before-after.png" width="720" alt="Illustration of the Dock menu before and after: three windows called Visual Studio Code become API server, Client emails and Release notes">
</p>

I had six VS Code windows open, and three of them were just called "Visual Studio Code". Finding the right one meant clicking through all of them.

VS Code names a window after its folder and the active editor. If a window has neither, because it only holds a terminal or an AI chat in the side bar, all you get is the app name. There's no built-in way to rename it, so I made one.

<p align="center">
  <img src="media/demo.gif" width="720" alt="Pressing the shortcut, typing a name, and the window title changing">
</p>

## Install

Search for **Rename Window** in the Extensions view, or run:

```sh
code --install-extension frank9615.rename-window
```

It's also [on the Marketplace](https://marketplace.visualstudio.com/items?itemName=frank9615.rename-window), and every [release](https://github.com/frank9615/vscode-rename-window/releases/latest) comes with the `.vsix`.

Needs VS Code 1.95 or newer.

## Usage

**1. Click the tag icon** in the status bar, bottom left.

<img src="media/step-1.png" width="720" alt="The tag icon at the bottom left of the VS Code status bar">

**2. Type a name** and press <kbd>Enter</kbd>.

<img src="media/step-2.png" width="720" alt="The box at the top of the window where you type the new name">

**3. That's it.** The name is in the title bar, and next to the tag. Click the tag again to change it, or clear the text to go back to the normal title.

<img src="media/step-3.png" width="720" alt="The new name in the title bar and in the status bar">

To see it in the Dock, right-click the VS Code icon.

### Without the mouse

Press <kbd>Ctrl</kbd>+<kbd>Cmd</kbd>+<kbd>N</kbd> on macOS, or <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>N</kbd> on Windows and Linux.

Or open the Command Palette and look for **Window: Rename This Window**.

<img src="media/command-palette.png" width="720" alt="Window: Rename This Window in the Command Palette">

### What happens to the old title

The name goes in front of what VS Code already shows, so you don't lose anything:

```
API server — index.ts — my-app
```

Windows with a folder remember their name the next time you open that folder. Empty windows keep theirs across reloads, until you close them.

## FAQ

**Can't I just set `window.title`?**

You can, but it's one setting for every window. Overriding it for a single project means a `.vscode/settings.json` that ends up in git, and an empty window has no workspace settings at all.

**Does it touch my settings?**

No. It only changes the *default* title format. Uninstall it and everything goes back to how it was.

**I already have a custom `window.title` and the name doesn't show up.**

Yours wins over the default. Add `${windowName}` wherever you want the name:

```json
"window.title": "${windowName}${separator}${activeEditorShort}${separator}${rootName}"
```

**Does it work on Windows and Linux?**

It should, but I've only tried it on macOS. One difference to expect: the title no longer ends with "Visual Studio Code" or shows the unsaved dot. If something looks off, [open an issue](https://github.com/frank9615/vscode-rename-window/issues).

## How it works

VS Code has a small internal command, `registerWindowTitleVariable`, that adds a variable to the title and reads its value from a context key. Context keys are separate in each window, so every window can have its own `${windowName}`.

The command isn't part of the public API and could change one day. There's an end-to-end test that drives the real VS Code to catch that.

The whole extension is [one short file](src/extension.js) with no runtime dependencies.

## Development

```sh
npm install
npm test          # unit tests, instant
npm run e2e       # real VS Code in a headless browser, downloads about 600 MB the first time
npm run package   # builds rename-window.vsix
npm run media     # retakes the screenshots in this README (needs ffmpeg)
```

`npm run e2e` needs the `code` command in your PATH, and Chromium for Playwright (`npx playwright install chromium`).

Bug reports and pull requests are welcome.

## License

[MIT](LICENSE)
