export interface SplitOutcome {
  metric: string | null;
  rest: string;
}

const LEADING_METRIC_RE =
  /^((?:(?:about|less than|more than|over|under|up to|roughly)\s+)?[$£€~]?\d[\d,.]*[kKmMbB%]?(?:x|\+)?)(?=\s|$)\s*(.*)$/i;

/**
 * Splits a leading headline number (including optional qualifier such as
 * "About" or "Less than") from the rest of a project's short outcome line so
 * ProjectLedger can render the number in the signal colour without requiring
 * a separate Keystatic field. Nonnumeric outcomes return metric: null.
 */
export function splitOutcomeHighlight(outcome: string): SplitOutcome {
  const trimmed = outcome.trim();
  if (!trimmed) return { metric: null, rest: "" };

  const match = LEADING_METRIC_RE.exec(trimmed);
  if (!match) {
    return { metric: null, rest: trimmed };
  }

  return {
    metric: match[1],
    rest: match[2],
  };
}
