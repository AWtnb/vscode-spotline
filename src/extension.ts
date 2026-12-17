import * as vscode from "vscode";

import { registerCommands } from "./commands";
import { registerEvents } from "./events";
import { Spotter } from "./spotter";

/**
 * Entry point. Builds the spotter and wires up commands and events.
 */
export const activate = (context: vscode.ExtensionContext) => {
  const config = vscode.workspace.getConfiguration("spotline");
  const opacity = Number(config.get("opacity")) || 0.4;
  const asTypewriter = Boolean(config.get("asTypewriter")) || false;
  const spotter = new Spotter(opacity, asTypewriter);

  registerCommands(context, spotter);
  registerEvents(context, spotter);
};

export const deactivate = () => {};
