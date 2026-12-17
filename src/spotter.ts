import * as vscode from "vscode";

import { EditorCursors } from "./editorCursors";
import { EditorState } from "./types";

/**
 * Manages per-editor spotline state and applies the blur decoration.
 */
export class Spotter {
  private readonly deco: vscode.TextEditorDecorationType;
  private readonly states = new WeakMap<vscode.TextEditor, EditorState>();
  private asTypewriter: boolean;

  constructor(opacity: number, asTypewriter: boolean) {
    this.deco = vscode.window.createTextEditorDecorationType({
      opacity: `${opacity} !important`,
    });
    this.asTypewriter = asTypewriter;
  }

  isApplied(editor: vscode.TextEditor): boolean {
    return this.states.has(editor);
  }

  isPinned(editor: vscode.TextEditor): boolean {
    return this.states.get(editor)?.pinned !== undefined;
  }

  isTypewriterMode(): boolean {
    return this.asTypewriter;
  }

  toggleTypewriterMode() {
    this.asTypewriter = !this.asTypewriter;
  }

  /**
   * Applies the spotline to the given editor only.
   * An editor that was not applied yet is registered as applied.
   */
  apply(editor: vscode.TextEditor) {
    let state = this.states.get(editor);
    if (!state) {
      state = { pinned: undefined };
      this.states.set(editor, state);
    }
    const cursors = new EditorCursors(editor, state.pinned);
    editor.setDecorations(this.deco, cursors.getInterCursorRanges());
  }

  /** Clears both the applied state and the pinned spans of the given editor. */
  reset(editor: vscode.TextEditor) {
    editor.setDecorations(this.deco, []);
    this.states.delete(editor);
  }

  /**
   * Pins the lines of the current selections in the given editor.
   * Once pinned, those lines stay highlighted even when the cursor moves.
   */
  pin(editor: vscode.TextEditor) {
    this.apply(editor);
    const state = this.states.get(editor);
    if (!state) {
      return;
    }
    state.pinned = editor.selections.map((sel) => ({
      startLine: sel.start.line,
      endLine: sel.end.line,
    }));
    this.apply(editor);
  }

  /** Releases the pinned spans and goes back to following the cursor. */
  unpin(editor: vscode.TextEditor) {
    const state = this.states.get(editor);
    if (!state) {
      return;
    }
    state.pinned = undefined;
    this.apply(editor);
  }

  /**
   * Shifts the pinned spans of the editor to follow line count changes caused by an edit.
   * Spans after the change are shifted, and a span containing the change has its end extended or shrunk.
   */
  shiftPinned(
    editor: vscode.TextEditor,
    change: vscode.TextDocumentContentChangeEvent,
  ) {
    const state = this.states.get(editor);
    if (!state || !state.pinned) {
      return;
    }
    const removed = change.range.end.line - change.range.start.line;
    const added = change.text.split("\n").length - 1;
    const delta = added - removed;
    if (delta === 0) {
      return;
    }
    const changeLine = change.range.start.line;
    state.pinned = state.pinned.map((span) => {
      if (span.endLine < changeLine) {
        return span;
      }
      if (changeLine < span.startLine) {
        return {
          startLine: span.startLine + delta,
          endLine: span.endLine + delta,
        };
      }
      return { startLine: span.startLine, endLine: span.endLine + delta };
    });
  }
}
