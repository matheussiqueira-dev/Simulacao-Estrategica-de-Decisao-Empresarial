// Shareable scenarios: inputs that differ from the defaults live in the query string.
// A pinned comparison baseline is written as `base=1` plus its own differences under `base_`.

import {
  type InputKey,
  type SimulationInput,
  defaultSimulationInput,
  inputKeys,
  sanitizeInput,
} from "./limits";

const BASE_FLAG = "base";
const BASE_PREFIX = "base_";

function readInput(params: URLSearchParams, prefix: string): SimulationInput {
  const candidate: Partial<Record<InputKey, unknown>> = {};
  for (const key of inputKeys) {
    const raw = params.get(prefix + key);
    if (raw !== null && raw.trim() !== "") candidate[key] = Number(raw);
  }
  return { ...defaultSimulationInput, ...sanitizeInput(candidate) };
}

function writeInput(params: URLSearchParams, input: SimulationInput, prefix: string) {
  for (const key of inputKeys) {
    if (input[key] !== defaultSimulationInput[key]) params.set(prefix + key, String(input[key]));
  }
}

/** Reads a query string; unknown keys, non-numbers and out-of-range values are dropped or clamped. */
export function inputFromSearch(search: string): SimulationInput {
  return readInput(new URLSearchParams(search), "");
}

/** Query string (without "?") holding only the values that differ from the defaults. */
export function searchFromInput(input: SimulationInput): string {
  const params = new URLSearchParams();
  writeInput(params, input, "");
  return params.toString();
}

/** The pinned baseline in a query string, or null when the link has no comparison. */
export function baseFromSearch(search: string): SimulationInput | null {
  const params = new URLSearchParams(search);
  return params.get(BASE_FLAG) === "1" ? readInput(params, BASE_PREFIX) : null;
}

/** Query string for the current scenario plus, when pinned, the comparison baseline. */
export function searchFromScenarios(current: SimulationInput, base: SimulationInput | null): string {
  const params = new URLSearchParams();
  writeInput(params, current, "");
  if (base) {
    params.set(BASE_FLAG, "1");
    writeInput(params, base, BASE_PREFIX);
  }
  return params.toString();
}
