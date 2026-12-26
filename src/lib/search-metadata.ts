const projectMetadata: Record<string, { title: string; description?: string }> =
  {
    "ai-chatbot": {
      title: "AI Chatbot and the capture gap | Korab Eland",
      description:
        "An AI chatbot answered after-hours chats, while a separate route was tested for email-only leads that had not reached the customer database.",
    },
    "ai-sms-pilot": {
      title: "AI SMS Pilot | Korab Eland",
      description:
        "An AI SMS pilot from startup vendor selection through launch, with privacy safeguards and a randomised holdout to measure the uplift.",
    },
    "call-tiering": {
      title: "Call Tiering | Korab Eland",
      description:
        "Using lead intent to rank calls, focus the team's limited capacity and identify where calling could stop without losing applications.",
    },
    "cx-strategy": {
      title: "CX Strategy | Korab Eland",
      description:
        "A customer experience strategy built from 21 workshops with 57 staff across 17 functions, with findings traced back to what staff said.",
    },
    "lead-scoring": { title: "Lead Scoring | Korab Eland" },
    evals: { title: "Model and agent evaluation suite | Korab Eland" },
    perian: { title: "Perian: small local models | Korab Eland" },
    "personal-os": {
      title: "Personal OS | Korab Eland",
      description:
        "Learning to give AI agents lasting context with an open-source personal system, then extending it with memory, automation and cross-model checks.",
    },
    "relocation-playbook": { title: "Relocation Playbook | Korab Eland" },
  };

const noteTitles: Record<string, string> = {
  "cognitive-debt": "Cognitive Debt | Korab Eland",
  "pascals-nebula": "Pascal's Nebula | Korab Eland",
  "sunday-morning-reflection": "Sunday Morning Reflection | Korab Eland",
  "system-designer-personal-os":
    "The AI tool I stopped tinkering with | Korab Eland",
};

export function projectSearchMetadata(
  slug: string,
  title: string,
  description: string,
) {
  return (
    projectMetadata[slug] ?? { title: `${title} | Korab Eland`, description }
  );
}

export function noteSearchMetadata(
  slug: string,
  title: string,
  description: string,
) {
  const descriptions: Record<string, string> = {
    "cognitive-debt":
      "A reflection on cognitive debt: the cost of moving quickly with AI while losing the shared understanding that keeps people in control.",
    "sunday-morning-reflection":
      "A reflection on handing work to AI agents, letting go of control and staying close enough to the work to understand what is happening.",
  };
  return {
    title: noteTitles[slug] ?? `${title} | Korab Eland`,
    description: descriptions[slug] ?? description,
  };
}
