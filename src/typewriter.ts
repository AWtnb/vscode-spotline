import * as vscode from "vscode";

/**
 * Scrolls the editor so that the last cursor position is centered.
 */
export const stickToCursor = (editor: vscode.TextEditor) => {
  const a = editor.selections.slice(-1)[0].active;
  const r = new vscode.Range(a, a);
  editor.revealRange(r, vscode.TextEditorRevealType.InCenter);
};
