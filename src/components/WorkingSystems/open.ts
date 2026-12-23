import { Machine } from "./machine";
import { start } from "./player";
import { PROJECTS } from "./scenes";

export const open = (root: HTMLElement, chosen?: number) =>
  start(
    root,
    PROJECTS.filter(({ name }) => name === root.dataset.workingModel),
    (canvas) => new Machine(canvas),
    chosen,
  );
