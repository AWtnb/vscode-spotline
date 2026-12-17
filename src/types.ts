/** Line span to keep highlighted (inclusive line indices). */
export type LineSpan = { startLine: number; endLine: number };

/** Per-editor state. */
export type EditorState = { pinned: LineSpan[] | undefined };

/** Stable key that survives TextEditor re-creation. */
export type EditorKey = string;
