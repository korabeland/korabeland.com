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

// Guard against IEEE-754 rounding pushing an exact tie (e.g. 0.6 vs
// 0.6000000000000001) across the break-even boundary.
export function isHybridWinner(hybrid: number, cloud: number): boolean {
  const tolerance = 1e-9 * Math.max(1, Math.abs(cloud), Math.abs(hybrid));
  return hybrid - cloud <= tolerance;
}

export const formatDollars = (amount: number): string =>
  `$${amount.toFixed(2)}`;

export const formatPercent = (fraction: number): string =>
  `${Math.round(fraction * 100)}%`;

export const formatTokens = (thousands: number): string =>
  `${(thousands * 1000).toLocaleString("en-US")} tokens`;

export function verdictText(cloud: number, hybrid: number): string {
  // Subtracts the rounded prices, so the three amounts on screen always add up.
  const saving = Number(cloud.toFixed(2)) - Number(hybrid.toFixed(2));
  const amount = formatDollars(Math.abs(saving));
  if (amount === "$0.00") return "Both cost the same";
  return `${saving > 0 ? "Local plus monitor" : "Cloud only"} is ${amount} cheaper`;
}
