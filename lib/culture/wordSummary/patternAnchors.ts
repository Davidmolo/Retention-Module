export const PATTERN_ANCHORS: Record<string, { opening: string; closing: string }> = {
  Persuader: {
    opening: "Confident, outgoing and decisive; leads through influence and ideas.",
    closing: "Generalist who persuades and delegates; benefits from follow-through support.",
  },
  Enterpriser: {
    opening: "Independent, urgent and results-driven; acts quickly on opportunity.",
    closing: "Entrepreneurial driver; prefers freedom to act and dislikes slow procedure.",
  },
  Debater: {
    opening: "Personable and steady, enjoys discussion, resists rigid rules.",
    closing: "Collaborative communicator who values harmony and flexibility.",
  },
  Specialist: {
    opening: "Reserved, cooperative and detail-focused; concentrates deeply on the task.",
    closing: "Specialist who values accuracy and clear expectations.",
  },
  Craftsman: {
    opening: "Reserved, patient and careful; takes pride in steady, quality work.",
    closing: "Dependable specialist who prefers predictable, well-defined work.",
  },
  "Technical Expert": {
    opening: "Independent, fast-moving and highly precise; masters technical detail.",
    closing: "Specialist who wants autonomy over exacting work.",
  },
  Chameleon: {
    opening: "Balanced profile; adapts style to the situation.",
    closing: "Flexible across roles; read the job context.",
  },
};

export function patternAnchorFor(label: string): { opening: string; closing: string } {
  return (
    PATTERN_ANCHORS[label] ?? {
      opening: "Describe the overall shape of the natural profile.",
      closing: "Synthesize strengths and trade-offs for role fit.",
    }
  );
}