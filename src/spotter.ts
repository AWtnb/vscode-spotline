import * as vscode from "vscode";

export type LineSpan = { startLine: number; endLine: number };

class EditorCursors {
  private readonly _editor: vscode.TextEditor;
  private readonly _spans: LineSpan[] | undefined;

  constructor(editor: vscode.TextEditor, spans?: LineSpan[]) {
    this._editor = editor;
    this._spans = spans;
  }

  private toLineRanges(): vscode.Range[] {
    if (this._spans) {
      return this._spans.map((span) => {
        const start = this.getLineStart(span.startLine);
        const end = this.getLineEnd(span.endLine);
        return new vscode.Range(start, end);
      });
    }
    return this._editor.selections.map((sel) => {
      const start = this.getLineStart(sel.start.line);
      const end = this.getLineEnd(sel.end.line);
      return new vscode.Range(start, end);
    });
  }

  private getOrderedRanges(): vscode.Range[] {
    return this.toLineRanges().sort(
      (a: vscode.Range, b: vscode.Range): number => {
        if (a.start.line < b.start.line) {
          return -1;
        }
        if (b.start.line < a.start.line) {
          return 1;
        }
        return 0;
      },
    );
  }

  /**
   * When multiple cursors are on the same line (or one end of a selection is on the same line as another cursor), `toLineRanges()` creates overlapping Ranges.
   * This method unites the overlapping Ranges with each other. The finally returned Ranges will not overlap at all.
   */
  private uniteRanges(): vscode.Range[] {
    const cursorRanges = this.getOrderedRanges();
    const ranges: vscode.Range[] = [];
    for (let i = 0; i < cursorRanges.length; i++) {
      const c = cursorRanges[i];
      if (i < 1) {
        ranges.push(c);
        continue;
      }
      const last = ranges[ranges.length - 1];
      if (last.intersection(c)) {
        ranges.pop();
        ranges.push(last.union(c));
      } else {
        ranges.push(c);
      }
    }
    return ranges;
  }

  private getLineEnd(lineIdx: number): vscode.Position {
    return this._editor.document.lineAt(lineIdx).range.end;
  }

  private getLineStart(lineIdx: number): vscode.Position {
    return this._editor.document.lineAt(lineIdx).range.start;
  }

  getInterCursorRanges(): vscode.Range[] {
    const ranges: vscode.Range[] = [];
    const sels = this.uniteRanges();
    const firstSelection = sels[0];
    if (0 < firstSelection.start.line) {
      const bof = this.getLineStart(0);
      const end = firstSelection.start;
      const range = new vscode.Range(bof, end);
      ranges.push(range);
    }
    for (let i = 1; i < sels.length; i++) {
      const start = sels[i - 1].end;
      const end = sels[i].start;
      const range = new vscode.Range(start, end);
      ranges.push(range);
    }
    const maxLineIdx = this._editor.document.lineCount - 1;
    const lastSelection = sels[sels.length - 1];
    if (lastSelection.end.line < maxLineIdx) {
      const start = lastSelection.end;
      const eof = this.getLineEnd(maxLineIdx);
      const range = new vscode.Range(start, eof);
      ranges.push(range);
    }
    return ranges;
  }
}

type EditorState = { pinned: LineSpan[] | undefined };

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
   * 指定エディタにだけスポットラインを適用する。
   * 未適用のエディタは適用状態として登録される。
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

  /** 指定エディタの適用と固定を解除する。 */
  reset(editor: vscode.TextEditor) {
    editor.setDecorations(this.deco, []);
    this.states.delete(editor);
  }

  /**
   * 指定エディタの選択範囲の行を固定する。
   * 固定後はカーソルを動かしても、この範囲が強調され続ける。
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

  unpin(editor: vscode.TextEditor) {
    const state = this.states.get(editor);
    if (!state) {
      return;
    }
    state.pinned = undefined;
    this.apply(editor);
  }

  /**
   * 編集による行数の増減に合わせて、そのエディタの固定範囲をずらす。
   * 変更が固定範囲より前ならシフト、範囲内なら終端を伸縮させる。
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
