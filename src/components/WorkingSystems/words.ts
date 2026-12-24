// The project names, page addresses and facts that the home page tree and the
// machines both tell, kept once so a corrected figure changes in both. A sentence
// about leaves or balls stays with the drawing it describes.

export const CHATBOT = {
  page: { name: "AI Chatbot", href: "/work/ai-chatbot" },
  before: {
    name: "Before",
    say: "20% to 50% of chats went unanswered, depending on the team.",
  },
  after: {
    name: "After",
    say: "The chatbot closes the gap. No after-hours chat was missed, and under 5% of its chats needed a person.",
  },
};

export const TIERING = {
  page: { name: "Call Tiering", href: "/work/call-tiering" },
  everyone: {
    name: "Call everyone",
    say: "One queue. Everyone gets the same effort, and the backlog keeps growing.",
  },
  sorted: {
    name: "Sort by intent",
    say: "Each lead is assigned a tier based on intent signals, so the strongest leads are called first.",
  },
  focused: {
    name: "Focus sales effort on high-intent leads",
    say: "Calls spent on it fell from about 30% to under 1%, and conversion held.",
  },
};

export const SCORING = {
  page: { name: "Lead Scoring", href: "/work/lead-scoring" },
  tiers: {
    name: "Three tiers",
    say: "Three tiers were too broad to show where calling should stop.",
  },
  levels: {
    name: "Ten levels",
    say: "Ten equal groups, ranked by chance of applying. Group 1 is the most likely.",
  },
  cutoff: {
    name: "Find the cutoff",
    say: "In testing, the lowest 19.7% of leads held only 4.5% of the applicants. That is where calling could stop.",
  },
};

export const PILOT = {
  page: { name: "AI SMS Pilot", href: "/work/ai-sms-pilot" },
  together: {
    name: "One group of leads",
    say: "New leads who left a phone number, all waiting for a first text.",
  },
  split: {
    name: "Split at random",
    say: "Chance sends 80% of leads to the AI agent. The other 20% keep the usual texts, so any difference can be measured fairly.",
  },
};

/** Each drawing names these steps for what it shows: a tree moved, or a row of dates. */
export const RELOCATION = {
  page: { name: "Relocation Playbook", href: "/lab/relocation-playbook" },
  problem:
    "An international move is dozens of problems that depend on each other.",
  plan: "Every fact and deadline sits in one plan, checked in a weekly review. The method is now a free, open-source kit.",
};
