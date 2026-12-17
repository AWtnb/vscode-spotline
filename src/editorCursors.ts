import * as vscode from "vscode";

import { LineSpan } from "./types";

/**
 * Computes the ranges to blur from an editor's cursors (or pinned spans).
 */
export class EditorCursors {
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

  /**
   * Returns the ranges between (and around) the highlighted lines, i.e. the ranges to blur.
   */
  getInterCursorRanges(): vscode.Range[] {
    const ranges: vscode.Range[] = [];
    const sels = this.uniteRanges();
    const firstSelection = sels[0];
    if (0 < firstSelection.start.line) {
      const bof = this.getLineStart(0);
      const end = firstSelection.start;
      ranges.push(new vscode.Range(bof, end));
    }
    for (let i = 1; i < sels.length; i++) {
      const start = sels[i - 1].end;
      const end = sels[i].start;
      ranges.push(new vscode.Range(start, end));
    }
    const maxLineIdx = this._editor.document.lineCount - 1;
    const lastSelection = sels[sels.length - 1];
    if (lastSelection.end.line < maxLineIdx) {
      const start = lastSelection.end;
      const eof = this.getLineEnd(maxLineIdx);
      ranges.push(new vscode.Range(start, eof));
    }
    return ranges;
  }
}
