import { describe, expect, it } from "vitest";

import { compareResults, comparisonMetrics, isImprovement } from "./compare";
import { runSimulation } from "./engine";
import { formatSignedCurrency, formatSignedPoints } from "./format";
import { defaultSimulationInput, simulationInputLimits } from "./limits";
import { baseFromSearch, searchFromInput, searchFromScenarios } from "./scenario-url";

const start = new Date(2026, 0, 1);
const normalizeSpaces = (text: string) => text.replace(/\s/g, " ");

describe("compareResults", () => {
  const base = runSimulation(defaultSimulationInput, start);
  const better = runSimulation({ ...defaultSimulationInput, price: 135, demand: 2600 }, start);

  it("derives every difference from the same engine outputs", () => {
    const rows = compareResults(base, better);
    expect(rows.map((row) => row.metric)).toEqual(comparisonMetrics);
    for (const row of rows) {
      expect(row.base).toBe(base[row.metric]);
      expect(row.current).toBe(better[row.metric]);
      expect(row.delta).toBeCloseTo(better[row.metric] - base[row.metric], 2);
    }
  });

  it("reports zero (never -0) and no direction when the scenarios match", () => {
    for (const row of compareResults(base, base)) {
      expect(Object.is(row.delta, 0)).toBe(true);
      expect(isImprovement(row)).toBeNull();
    }
  });

  it("treats more profit and less risk as improvements", () => {
    const rows = compareResults(base, better);
    const byMetric = Object.fromEntries(rows.map((row) => [row.metric, row]));
    expect(byMetric.monthly_profit.delta).toBeGreaterThan(0);
    expect(isImprovement(byMetric.monthly_profit)).toBe(true);
    expect(byMetric.risk_index.delta).toBeLessThan(0);
    expect(isImprovement(byMetric.risk_index)).toBe(true);

    const reversed = Object.fromEntries(compareResults(better, base).map((row) => [row.metric, row]));
    expect(isImprovement(reversed.annual_profit)).toBe(false);
    expect(isImprovement(reversed.risk_index)).toBe(false);
  });
});

describe("comparison query string", () => {
  it("round-trips the current scenario and the pinned baseline", () => {
    const current = { ...defaultSimulationInput, price: 150 };
    const base = { ...defaultSimulationInput, demand: 2600 };
    const search = searchFromScenarios(current, base);
    expect(search).toBe("price=150&base=1&base_demand=2600");
    expect(baseFromSearch(`?${search}`)).toEqual(base);
  });

  it("keeps a default baseline with only the flag", () => {
    expect(searchFromScenarios(defaultSimulationInput, defaultSimulationInput)).toBe("base=1");
    expect(baseFromSearch("?base=1")).toEqual(defaultSimulationInput);
  });

  it("has no baseline without the flag and matches the single-scenario string", () => {
    const current = { ...defaultSimulationInput, price: 150 };
    expect(searchFromScenarios(current, null)).toBe(searchFromInput(current));
    expect(baseFromSearch("?base_demand=2600")).toBeNull();
    expect(baseFromSearch("?base=0&base_demand=2600")).toBeNull();
  });

  it("clamps an out-of-range baseline like the current scenario", () => {
    expect(baseFromSearch("?base=1&base_demand=999999&base_price=abc")).toEqual({
      ...defaultSimulationInput,
      demand: simulationInputLimits.demand.max,
    });
  });
});

describe("signed formatting", () => {
  it.each([
    [1200, "+R$ 1.200"],
    [-300.4, "-R$ 300"],
    [-0.3, "R$ 0"],
    [0, "R$ 0"],
  ])("formats the currency difference %d as %j", (value, expected) => {
    expect(normalizeSpaces(formatSignedCurrency(value))).toBe(expected);
  });

  it.each([
    [0.125, "+13 pts"],
    [-0.4, "-40 pts"],
    [-0.004, "0 pts"],
    [0, "0 pts"],
  ])("formats the risk difference %d as %j", (value, expected) => {
    expect(formatSignedPoints(value)).toBe(expected);
  });
});
