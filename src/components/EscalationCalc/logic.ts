export function cloudCost(
  jobSizeKTokens: number,
  cloudPricePerK: number,
): number {
  return jobSizeKTokens * cloudPricePerK;
}

export function localCost(
  jobSizeKTokens: number,
  localPricePerK: number,
): number {
  return jobSizeKTokens * localPricePerK;
}

export function hybridCost(
  jobSizeKTokens: number,
  cloudPricePerK: number,
  localPricePerK: number,
  monitorCost: number,
  takeoverRate: number,
): number {
  return (
    localCost(jobSizeKTokens, localPricePerK) +
    monitorCost +
    takeoverRate * cloudCost(jobSizeKTokens, cloudPricePerK)
  );
}

export function breakEvenTakeover(
  jobSizeKTokens: number,
  cloudPricePerK: number,
  localPricePerK: number,
  monitorCost: number,
): number {
  const cloud = cloudCost(jobSizeKTokens, cloudPricePerK);
  if (cloud === 0) return 0;
  return (
    (cloud - localCost(jobSizeKTokens, localPricePerK) - monitorCost) / cloud
  );
}

export function breakEvenMonitor(
  jobSizeKTokens: number,
  cloudPricePerK: number,
  localPricePerK: number,
  takeoverRate: number,
): number {
  return (
    cloudCost(jobSizeKTokens, cloudPricePerK) -
    localCost(jobSizeKTokens, localPricePerK) -
    takeoverRate * cloudCost(jobSizeKTokens, cloudPricePerK)
  );
}

// The colors and the result line compare the prices as shown, so a gap too small
// to show is a tie in both, and the three amounts on screen always add up.
const asShown = (amount: number): number => Number(amount.toFixed(2));

/** A tie counts as a win for local plus monitor. */
export const isHybridWinner = (hybrid: number, cloud: number): boolean =>
  asShown(hybrid) <= asShown(cloud);

export const formatDollars = (amount: number): string =>
  `$${amount.toFixed(2)}`;

export const formatPercent = (fraction: number): string =>
  `${Math.round(fraction * 100)}%`;

export const formatTokens = (thousands: number): string =>
  `${(thousands * 1000).toLocaleString("en-US")} tokens`;

export function verdictText(cloud: number, hybrid: number): string {
  const saving = asShown(cloud) - asShown(hybrid);
  if (saving === 0) return "Both cost the same";
  const cheaper = saving > 0 ? "Local plus monitor" : "Cloud only";
  return `${cheaper} is ${formatDollars(Math.abs(saving))} cheaper`;
}
