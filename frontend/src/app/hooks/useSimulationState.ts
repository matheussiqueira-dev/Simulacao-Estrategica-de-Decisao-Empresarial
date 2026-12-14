'use client';

import { useEffect, useMemo, useReducer, useSyncExternalStore } from "react";

import { runSimulation } from "@/lib/simulation/engine";
import {
  type InputKey,
  type SimulationInput,
  clampToLimit,
  defaultSimulationInput,
  simulationInputLimits,
} from "@/lib/simulation/limits";
import {
  baseFromSearch,
  inputFromSearch,
  searchFromInput,
  searchFromScenarios,
} from "@/lib/simulation/scenario-url";

const URL_SYNC_DELAY_MS = 300;

type State = {
  variables: SimulationInput;
  /** Comparison baseline pinned by the visitor; null when no comparison is open. */
  base: SimulationInput | null;
};

type Action =
  | { type: "setVar"; key: InputKey; value: number }
  | { type: "replace"; input: SimulationInput; base: SimulationInput | null }
  | { type: "pinBase" }
  | { type: "clearBase" };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "setVar":
      return state.variables[action.key] === action.value
        ? state
        : { ...state, variables: { ...state.variables, [action.key]: action.value } };
    case "replace":
      return { variables: action.input, base: action.base };
    case "pinBase":
      return { ...state, base: state.variables };
    case "clearBase":
      return { ...state, base: null };
    default:
      return state;
  }
}

const initialState: State = { variables: defaultSimulationInput, base: null };

// The projection starts at the visitor's current month. The prerendered HTML has no
// visitor, so it renders without month names and the client fills them in on hydration.
const subscribeToNothing = () => () => {};
const currentMonthIndex = () => {
  const now = new Date();
  return now.getFullYear() * 12 + now.getMonth();
};
const noMonthOnServer = () => null;

export function useSimulationState() {
  const [{ variables, base }, dispatch] = useReducer(reducer, initialState);
  const monthIndex = useSyncExternalStore(subscribeToNothing, currentMonthIndex, noMonthOnServer);

  // A shared link opens with its scenario (and baseline); invalid values are dropped or clamped.
  useEffect(() => {
    const fromUrl = inputFromSearch(window.location.search);
    const baseFromUrl = baseFromSearch(window.location.search);
    if (searchFromInput(fromUrl) !== "" || baseFromUrl) {
      dispatch({ type: "replace", input: fromUrl, base: baseFromUrl });
    }
  }, []);

  // Keep the address bar shareable. Debounced: dragging a slider changes the value many
  // times per second, and browsers throttle (Safari throws on) rapid history updates.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const search = searchFromScenarios(variables, base);
      const next = search ? `${window.location.pathname}?${search}` : window.location.pathname;
      if (next === window.location.pathname + window.location.search) return;
      try {
        window.history.replaceState(window.history.state, "", next);
      } catch {
        // A rejected history update only leaves the previous URL in place.
      }
    }, URL_SYNC_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [variables, base]);

  const start = useMemo(
    () =>
      monthIndex === null ? new Date(2000, 0, 1) : new Date(Math.floor(monthIndex / 12), monthIndex % 12, 1),
    [monthIndex],
  );
  const result = useMemo(() => runSimulation(variables, start), [variables, start]);
  const baseResult = useMemo(() => (base ? runSimulation(base, start) : null), [base, start]);

  const updateVariable = (key: InputKey, value: number) => {
    // An empty or invalid field never reaches the engine; out-of-range values are clamped.
    if (!Number.isFinite(value)) return;
    dispatch({ type: "setVar", key, value: clampToLimit(value, simulationInputLimits[key]) });
  };

  return {
    variables,
    result,
    /** Projection months, or null until the visitor's month is known. */
    months: monthIndex === null ? null : result.months,
    updateVariable,
    /** Results of the pinned baseline, from the same engine; null without a comparison. */
    baseResult,
    pinBase: () => dispatch({ type: "pinBase" }),
    clearBase: () => dispatch({ type: "clearBase" }),
  };
}
