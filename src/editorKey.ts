import * as vscode from "vscode";

import { EditorKey } from "./types";

/**
 * Builds a key from the document URI and the view column.
 * TextEditor instances are re-created by VS Code when groups change, so they cannot be used as keys.
 */
export const toEditorKey = (editor: vscode.TextEditor): EditorKey => {
  return `${editor.document.uri.toString()}#${editor.viewColumn ?? 0}`;
};
