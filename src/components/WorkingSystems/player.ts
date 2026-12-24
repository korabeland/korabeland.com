// The controls around a drawing: pick a project, step through it, pause, and one
// play-through that stops by itself.

/** What the controls need from whatever draws the steps. */
export interface Drawing<Step> {
  /** At rest, so the play-through may move on. */
  readonly done: boolean;
  /** `still` shows the finished step without moving anything on the way. */
  show(step: Step, still: boolean): void;
  stop(): void;
  run(): void;
}

interface StepText {
  name: string;
  /** The caption. */
  say: string;
  /** What the finished drawing shows, for a screen reader. */
  alt: string;
}

export interface Showcase<Step extends StepText> {
  name: string;
  href: string;
  steps: Step[];
  /** The steps the play-through shows, in order. */
  tour: number[];
}

/** Quiet time on a finished scene before the play-through moves on. */
const DWELL = 2500;
const POLL = 250;

/**
 * A page with one project leaves out its picker, arrows and "Read about" link.
 * `chosen` is the step of the first project that a visitor pressed before this
 * loaded: it shows in place of the play-through.
 */
export function start<Step extends StepText>(
  root: HTMLElement,
  projects: Showcase<Step>[],
  draw: (canvas: HTMLCanvasElement) => Drawing<NoInfer<Step>>,
  chosen?: number,
) {
  /** Every project and step the play-through shows, in order. */
  const tour = projects.flatMap(({ tour }, project) =>
    tour.map((step): [number, number] => [project, step]),
  );
  const find = <T extends Element>(selector: string) => {
    const found = root.querySelector<T>(selector);
    if (!found) throw new Error(`player: missing ${selector}`);
    return found;
  };
  const canvas = find<HTMLCanvasElement>("canvas");
  const steps = find<HTMLElement>("[data-steps]");
  const say = find<HTMLElement>("[data-say]");
  const read = root.querySelector<HTMLAnchorElement>("[data-read]");
  const now = root.querySelector<HTMLElement>("[data-now]");
  const count = root.querySelector<HTMLElement>("[data-count]");
  const picks = [...root.querySelectorAll<HTMLButtonElement>("[data-pick]")];
  const plays = [...root.querySelectorAll<HTMLButtonElement>("[data-play]")];
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const drawing = draw(canvas);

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
      stopped: projects.length > 1 ? "Play all" : "Play again",
    }[next];
    for (const button of plays) {
      button.textContent = label;
      button.hidden = reduced.matches;
    }
  };

  const restStep = (p: number) =>
    reduced.matches ? projects[p].steps.length - 1 : projects[p].tour[0];

  const render = (byVisitor: boolean) => {
    const current = projects[project];
    for (const pick of picks) {
      pick.setAttribute(
        "aria-pressed",
        String(Number(pick.dataset.pick) === project),
      );
    }
    if (now) now.textContent = current.name;
    if (count) count.textContent = `${project + 1} of ${projects.length}`;
    canvas.setAttribute("aria-label", current.steps[step].alt);
    // Buttons the page already holds for this project stay: replacing one that
    // has the keyboard's focus would send that visitor back to the page's top.
    if (steps.dataset.project !== current.name) {
      steps.dataset.project = current.name;
      steps.replaceChildren(
        ...current.steps.map((entry) => {
          const button = document.createElement("button");
          button.type = "button";
          button.textContent = entry.name;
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
    if (read) {
      read.textContent = `Read about ${current.name}`;
      read.href = current.href;
    }
  };

  const show = (p: number, s: number, byVisitor = false) => {
    project = p;
    step = s;
    render(byVisitor);
    drawing.show(projects[p].steps[s], reduced.matches);
  };

  const choose = (p: number, s: number) => {
    setState("stopped");
    show(p, s, true);
  };

  const advance = () => {
    let quiet = 0;
    const poll = () => {
      quiet = drawing.done ? quiet + POLL : 0;
      if (quiet < DWELL) {
        timer = window.setTimeout(poll, POLL);
        return;
      }
      turn++;
      if (turn < tour.length) {
        show(...tour[turn]);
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
  steps.addEventListener("click", (event) => {
    const button = (event.target as Element).closest("button");
    if (button) choose(project, [...steps.children].indexOf(button));
  });
  for (const [selector, by] of [
    ["[data-prev]", -1],
    ["[data-next]", 1],
  ] as const) {
    root.querySelector(selector)?.addEventListener("click", () => {
      const p = (project + by + projects.length) % projects.length;
      choose(p, restStep(p));
    });
  }
  for (const button of plays) {
    button.addEventListener("click", () => {
      if (state === "playing") {
        setState("paused");
        drawing.stop();
        return;
      }
      if (state === "paused") {
        setState("playing");
        drawing.run();
      } else {
        setState("playing");
        turn = 0;
        show(...tour[turn]);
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

  if (chosen !== undefined) {
    choose(0, chosen);
    return;
  }
  const playThrough = !reduced.matches;
  setState(playThrough ? "playing" : "stopped");
  show(0, restStep(0));
  if (playThrough) advance();
}
