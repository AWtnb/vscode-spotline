import * as vscode from "vscode";

import { Spotter } from "./spotter";

const stickToCursor = (editor: vscode.TextEditor) => {
  const a = editor.selections.slice(-1)[0].active;
  const r = new vscode.Range(a, a);
  editor.revealRange(r, vscode.TextEditorRevealType.InCenter);
};

export function activate(context: vscode.ExtensionContext) {
  const config = vscode.workspace.getConfiguration("spotline");
  const opacity = Number(config.get("opacity")) || 0.4;
  const asTypewriter = Boolean(config.get("asTypewriter")) || false;
  const SPOTTER = new Spotter(opacity, asTypewriter);

  context.subscriptions.push(
    vscode.commands.registerCommand("spotline.apply", () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor) {
        return;
      }
      if (SPOTTER.isApplied(editor)) {
        SPOTTER.reset(editor);
        return;
      }
      if (SPOTTER.isTypewriterMode()) {
        stickToCursor(editor);
      }
      SPOTTER.apply(editor);
    }),
  );

  context.subscriptions.push(
    vscode.commands.registerCommand("spotline.reset", () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor || !SPOTTER.isApplied(editor)) {
        return;
      }
      SPOTTER.reset(editor);
    }),
  );

  context.subscriptions.push(
    vscode.commands.registerCommand("spotline.pin", () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor) {
        return;
      }
      SPOTTER.pin(editor);
    }),
  );

  context.subscriptions.push(
    vscode.commands.registerCommand("spotline.unpin", () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor) {
        return;
      }
      SPOTTER.unpin(editor);
    }),
  );

  context.subscriptions.push(
    vscode.commands.registerCommand("spotline.toggleTypewriter", () => {
      SPOTTER.toggleTypewriterMode();
    }),
  );

  vscode.window.onDidChangeActiveTextEditor((editor) => {
    if (!editor || !SPOTTER.isApplied(editor)) {
      return;
    }
    SPOTTER.apply(editor);
  });

  vscode.workspace.onDidChangeTextDocument((ev) => {
    vscode.window.visibleTextEditors.forEach((editor) => {
      if (editor.document !== ev.document || !SPOTTER.isApplied(editor)) {
        return;
      }
      ev.contentChanges.forEach((change) =>
        SPOTTER.shiftPinned(editor, change),
      );
      SPOTTER.apply(editor);
    });
  });

  vscode.window.onDidChangeTextEditorSelection((ev) => {
    const editor = ev.textEditor;
    if (!SPOTTER.isApplied(editor)) {
      return;
    }
    SPOTTER.apply(editor);
    // 固定中はカーソルに追従させない
    if (SPOTTER.isPinned(editor) || !SPOTTER.isTypewriterMode()) {
      return;
    }
    if (ev.kind == vscode.TextEditorSelectionChangeKind.Mouse) {
      return;
    }
    stickToCursor(editor);
  });
}

export function deactivate() {}
