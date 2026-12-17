/** Line span to keep highlighted (inclusive line indices). */
export type LineSpan = { startLine: number; endLine: number };

/** Per-editor state. */
export type EditorState = { pinned: LineSpan[] | undefined };
