import { budget } from "./data";

export function budgetVerdict(cost: number): string {
  return cost <= budget.limit
    ? `Within the $${budget.limit} budget`
    : `Over the $${budget.limit} budget`;
}
