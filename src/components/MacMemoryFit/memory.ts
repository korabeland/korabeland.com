// Memory fit logic for the will-it-fit calculator. Formulas and worked cases
// come from docs/lab/will-it-fit.md (Formula and Section 4). All values are
// approximate estimates, not live measurements; functions return unrounded
// numbers and only display rounds to 1 decimal place.

export type FitStatus = "Comfortable" | "Tight" | "Won't fit";

export function reserveGb(deviceType: string, totalRamGb: number): number {
  if (deviceType === "mac") {
    return Math.max(4, totalRamGb * 0.25);
  }
  if (deviceType === "gpu") {
    return Math.min(2.5, Math.max(1.0, totalRamGb * 0.08));
  }
  return Math.max(4, Math.min(10, totalRamGb * 0.25));
}

export function weightsGb(paramsB: number, bitsPerWeight: number): number {
  return (paramsB * bitsPerWeight) / 8;
}

export function kvCacheGb(
  layers: number,
  kvHeads: number,
  headDim: number,
  contextTokens: number,
): number {
  if (contextTokens === 0) {
    return 0;
  }
  return (2 * layers * kvHeads * headDim * 2 * contextTokens) / 1e9;
}

export function totalGb(
  reserve: number,
  weights: number,
  cache: number,
): number {
  return reserve + weights + cache;
}

export function headroomGb(totalRamGb: number, total: number): number {
  return totalRamGb - total;
}

export function fitStatus(headroom: number, totalRamGb: number): FitStatus {
  if (headroom >= totalRamGb * 0.12) {
    return "Comfortable";
  }
  if (headroom >= 0) {
    return "Tight";
  }
  return "Won't fit";
}
