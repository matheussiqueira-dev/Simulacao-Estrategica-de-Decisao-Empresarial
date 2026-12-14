// Scenario comparison: the current scenario against a baseline the visitor pinned.
// Both results come from the same engine; this module only derives the differences.

import type { SimulationResult } from "./engine";

export type ComparisonMetric = "monthly_profit" | "annual_profit" | "cash_flow" | "risk_index";

export type ComparisonRow = {
  metric: ComparisonMetric;
  base: number;
  current: number;
  /** current − base, rounded like the engine outputs (cents; three decimals for the index). */
  delta: number;
};

export const comparisonMetrics: readonly ComparisonMetric[] = [
  "monthly_profit",
  "annual_profit",
  "cash_flow",
  "risk_index",
];

const digitsFor = (metric: ComparisonMetric) => (metric === "risk_index" ? 3 : 2);

export function compareResults(base: SimulationResult, current: SimulationResult): ComparisonRow[] {
  return comparisonMetrics.map((metric) => {
    const factor = 10 ** digitsFor(metric);
    const delta = Math.round((current[metric] - base[metric]) * factor) / factor;
    // Avoid "-0" reaching the formatter when both values are equal.
    return { metric, base: base[metric], current: current[metric], delta: delta === 0 ? 0 : delta };
  });
}

/** Higher profit and cash are better; a higher risk index is worse. */
export function isImprovement(row: ComparisonRow): boolean | null {
  if (row.delta === 0) return null;
  return row.metric === "risk_index" ? row.delta < 0 : row.delta > 0;
}
