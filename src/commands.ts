import * as vscode from "vscode";

import { Spotter } from "./spotter";
import { stickToCursor } from "./typewriter";

/**
 * Registers all extension commands.
 */
export const registerCommands = (
  context: vscode.ExtensionContext,
  spotter: Spotter,
) => {
  const register = (id: string, handler: () => void) => {
    context.subscriptions.push(vscode.commands.registerCommand(id, handler));
  };

  register("spotline.apply", () => {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
      return;
    }
    if (spotter.isApplied(editor)) {
      spotter.reset(editor);
      return;
    }
    if (spotter.isTypewriterMode()) {
      stickToCursor(editor);
    }
    spotter.apply(editor);
  });

  register("spotline.reset", () => {
    const editor = vscode.window.activeTextEditor;
    if (!editor || !spotter.isApplied(editor)) {
      return;
    }
    spotter.reset(editor);
  });

  register("spotline.pin", () => {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
      return;
    }
    spotter.pin(editor);
  });

  register("spotline.unpin", () => {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
      return;
    }
    spotter.unpin(editor);
  });

  register("spotline.toggleTypewriter", () => {
    spotter.toggleTypewriterMode();
  });
};
