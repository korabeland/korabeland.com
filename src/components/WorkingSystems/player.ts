// The controls around the machine: pick a project, step through it, pause, and
// one play-through that stops by itself.

import { Machine } from "./machine";
import { PROJECTS } from "./scenes";

/** Quiet time on a finished scene before the play-through moves on. */
const DWELL = 2500;
const POLL = 250;
/** Every project and step the play-through shows, in order. */
const TOUR = PROJECTS.flatMap(({ tour }, project) =>
  tour.map((step): [number, number] => [project, step]),
);

export function start(root: HTMLElement) {
  const find = <T extends Element>(selector: string) => {
    const found = root.querySelector<T>(selector);
    if (!found) throw new Error(`working systems: missing ${selector}`);
    return found;
  };
  const canvas = find<HTMLCanvasElement>("canvas");
  const steps = find<HTMLElement>("[data-steps]");
  const say = find<HTMLElement>("[data-say]");
  const read = find<HTMLAnchorElement>("[data-read]");
  const now = find<HTMLElement>("[data-now]");
  const count = find<HTMLElement>("[data-count]");
  const picks = [...root.querySelectorAll<HTMLButtonElement>("[data-pick]")];
  const plays = [...root.querySelectorAll<HTMLButtonElement>("[data-play]")];
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const machine = new Machine(canvas);

  let project = 0;
  let step = 0;
  let timer = 0;
  let turn = 0;
  // "paused" keeps the play-through's place; "stopped" forgets it.
  let state: "playing" | "paused" | "stopped" = "stopped";

  const setState = (next: typeof state) => {
    state = next;
    window.clearTimeout(timer);
    const label = {
      playing: "Pause",
      paused: "Play",
      stopped: PROJECTS.length === 2 ? "Play both" : "Play all",
    }[next];
    for (const button of plays) {
      button.textContent = label;
      button.hidden = reduced.matches;
    }
  };

  const restStep = (p: number) =>
    reduced.matches ? PROJECTS[p].steps.length - 1 : PROJECTS[p].tour[0];

  const render = (byVisitor: boolean) => {
    const current = PROJECTS[project];
    for (const pick of picks) {
      pick.setAttribute(
        "aria-pressed",
        String(Number(pick.dataset.pick) === project),
      );
    }
    now.textContent = current.name;
    count.textContent = `${project + 1} of ${PROJECTS.length}`;
    canvas.setAttribute("aria-label", current.alt);
    if (steps.dataset.project !== current.slug) {
      steps.dataset.project = current.slug;
      steps.replaceChildren(
        ...current.steps.map((entry, i) => {
          const button = document.createElement("button");
          button.type = "button";
          button.textContent = entry.name;
          button.addEventListener("click", () => choose(project, i));
          return button;
        }),
      );
    }
    [...steps.children].forEach((button, i) => {
      button.setAttribute("aria-pressed", String(i === step));
    });
    // Announced only when the visitor asked for it, not on every auto advance.
    say.setAttribute("aria-live", byVisitor ? "polite" : "off");
    say.textContent = current.steps[step].say;
    read.textContent = `Read about ${current.name}`;
    read.href = `/work/${current.slug}`;
  };

  const show = (p: number, s: number, byVisitor = false) => {
    project = p;
    step = s;
    render(byVisitor);
    machine.show(PROJECTS[p].steps[s].scene, reduced.matches);
  };

  const choose = (p: number, s: number) => {
    setState("stopped");
    show(p, s, true);
  };

  const advance = () => {
    let quiet = 0;
    const poll = () => {
      quiet = machine.done ? quiet + POLL : 0;
      if (quiet < DWELL) {
        timer = window.setTimeout(poll, POLL);
        return;
      }
      turn++;
      if (turn < TOUR.length) {
        show(...TOUR[turn]);
        advance();
      } else {
        setState("stopped");
      }
    };
    timer = window.setTimeout(poll, POLL);
  };

  for (const pick of picks) {
    pick.addEventListener("click", () => {
      const p = Number(pick.dataset.pick);
      choose(p, restStep(p));
    });
  }
  for (const [selector, by] of [
    ["[data-prev]", -1],
    ["[data-next]", 1],
  ] as const) {
    find<HTMLButtonElement>(selector).addEventListener("click", () => {
      const p = (project + by + PROJECTS.length) % PROJECTS.length;
      choose(p, restStep(p));
    });
  }
  for (const button of plays) {
    button.addEventListener("click", () => {
      if (state === "playing") {
        setState("paused");
        machine.pause();
        return;
      }
      if (state === "paused") {
        setState("playing");
        machine.resume();
      } else {
        setState("playing");
        turn = 0;
        show(...TOUR[turn]);
      }
      advance();
    });
  }
  // A keyboard visitor is reading, so the page stops moving on from under them.
  root.addEventListener("focusin", (event) => {
    const target = event.target as HTMLElement;
    if (
      state === "playing" &&
      target.matches(":focus-visible") &&
      !target.matches("[data-play]")
    ) {
      setState("stopped");
    }
  });
  reduced.addEventListener("change", () => {
    setState("stopped");
    show(project, step);
  });

  const playThrough = !reduced.matches;
  setState(playThrough ? "playing" : "stopped");
  show(0, restStep(0));
  if (playThrough) advance();
}
