# spotline

Got inspired by: [L3v3L/vs-focus](https://github.com/L3v3L/vs-focus).

## Features

`spotline.apply` ( <kbd>ctrl+f8</kbd> )

- Blurs unselected lines.
- Run again or use `spotline.reset` ( <kbd>ctrl+shift+f8</kbd> ) to clear blur.
- Applied only to the active editor. Other editors and editor groups are not affected.
- The blur is kept when you split, move or create editor groups.

`spotline.pin` / `spotline.unpin`

- `spotline.pin` keeps the currently selected lines highlighted even after the cursor moves.
- Pinned lines follow edits: they shift when lines are added or removed above them.
- `spotline.unpin` releases the pinned lines and goes back to following the cursor.
- Pinning is also per editor.

## Configuration

In `settings.json` :

- Opacity of unselected lines can be modified with `spotline.opacity` .
- If `spotline.asTypewriter` is `true`, the first selection sticks to the center of window (so-called typewriter scroll) .
    - scroll mode can be toggled with `spotline.toggleTypewriter` command.
    - scrolling is suspended while lines are pinned.


## Development

The extension is published to the Visual Studio Marketplace using a GitHub Action.
To publish a new version, update the version in `package.json` and related files with the `npm version` command, then click **Run workflow** on the GitHub Actions page.


---

**Enjoy!**