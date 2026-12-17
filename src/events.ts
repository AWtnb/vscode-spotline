import * as vscode from "vscode";

import { Spotter } from "./spotter";
import { stickToCursor } from "./typewriter";

/**
 * Subscribes to editor, document and selection change events.
 */
export const registerEvents = (
  context: vscode.ExtensionContext,
  spotter: Spotter,
) => {
  context.subscriptions.push(
    vscode.window.onDidChangeActiveTextEditor((editor) => {
      if (!editor || !spotter.isApplied(editor)) {
        return;
      }
      spotter.apply(editor);
    }),
  );

  context.subscriptions.push(
    vscode.workspace.onDidChangeTextDocument((ev) => {
      vscode.window.visibleTextEditors.forEach((editor) => {
        if (editor.document !== ev.document || !spotter.isApplied(editor)) {
          return;
        }
        ev.contentChanges.forEach((change) =>
          spotter.shiftPinned(editor, change),
        );
        spotter.apply(editor);
      });
    }),
  );

  context.subscriptions.push(
    vscode.window.onDidChangeTextEditorSelection((ev) => {
      const editor = ev.textEditor;
      if (!spotter.isApplied(editor)) {
        return;
      }
      spotter.apply(editor);
      // Do not follow the cursor while pinned.
      if (spotter.isPinned(editor) || !spotter.isTypewriterMode()) {
        return;
      }
      if (ev.kind == vscode.TextEditorSelectionChangeKind.Mouse) {
        return;
      }
      stickToCursor(editor);
    }),
  );

  context.subscriptions.push(
    vscode.window.onDidChangeVisibleTextEditors((editors) => {
      spotter.refreshVisible(editors);
    }),
  );
};
