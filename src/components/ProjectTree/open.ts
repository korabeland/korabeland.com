import { start } from "../WorkingSystems/player";
import { PROJECTS } from "./scenes";
import { Tree } from "./tree";

export const open = (root: HTMLElement) =>
  start(root, PROJECTS, (canvas) => new Tree(canvas));
