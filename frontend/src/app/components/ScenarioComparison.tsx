import clsx from "clsx";

import { type ComparisonMetric, compareResults, isImprovement } from "@/lib/simulation/compare";
import type { SimulationResult } from "@/lib/simulation/engine";
import { formatCurrency, formatSignedCurrency, formatSignedPoints } from "@/lib/simulation/format";

const metricLabels: Record<ComparisonMetric, string> = {
  monthly_profit: "Lucro mensal",
  annual_profit: "Lucro anual",
  cash_flow: "Fluxo de caixa mensal",
  risk_index: "Índice de risco",
};

const formatValue = (metric: ComparisonMetric, value: number) =>
  metric === "risk_index" ? `${Math.round(value * 100)} de 100` : formatCurrency(value);

const formatDelta = (metric: ComparisonMetric, value: number) =>
  metric === "risk_index" ? formatSignedPoints(value) : formatSignedCurrency(value);

type ScenarioComparisonProps = {
  result: SimulationResult;
  baseResult: SimulationResult | null;
  onPin: () => void;
  onClear: () => void;
};

const actionClass =
  "inline-flex min-h-control items-center rounded-control text-small font-medium text-accent";

export function ScenarioComparison({ result, baseResult, onPin, onClear }: ScenarioComparisonProps) {
  return (
    <section
      aria-labelledby="comparison-heading"
      className="mt-4 rounded-card border border-line bg-surface p-5 lg:p-6"
    >
      <h3 id="comparison-heading" className="text-h4 text-fg">
        Comparar com uma base
      </h3>
      {baseResult === null ? (
        <>
          <p className="mt-1 text-caption text-fg-secondary">
            Fixe o cenário atual como base, ajuste as premissas e veja a diferença calculada pelo
            mesmo modelo. A comparação vai junto no link.
          </p>
          <button type="button" onClick={onPin} className={clsx(actionClass, "mt-2")}>
            Fixar cenário atual como base
          </button>
        </>
      ) : (
        <>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-caption">
              <caption className="sr-only">Cenário atual comparado com a base fixada</caption>
              <thead>
                <tr className="border-b border-line-strong text-left text-fg-secondary">
                  <th scope="col" className="py-2 pr-3 font-semibold">
                    Indicador
                  </th>
                  <th scope="col" className="hidden py-2 pr-3 text-right font-semibold min-[480px]:table-cell">
                    Base
                  </th>
                  <th scope="col" className="py-2 pr-3 text-right font-semibold">
                    Atual
                  </th>
                  <th scope="col" className="py-2 text-right font-semibold">
                    Diferença
                  </th>
                </tr>
              </thead>
              <tbody>
                {compareResults(baseResult, result).map((row) => {
                  const improvement = isImprovement(row);
                  return (
                    <tr key={row.metric} className="border-b border-line text-fg">
                      <th scope="row" className="py-2 pr-3 text-left font-normal">
                        {metricLabels[row.metric]}
                      </th>
                      <td className="ms-num hidden whitespace-nowrap py-2 pr-3 text-right min-[480px]:table-cell">
                        {formatValue(row.metric, row.base)}
                      </td>
                      <td className="ms-num whitespace-nowrap py-2 pr-3 text-right">
                        {formatValue(row.metric, row.current)}
                      </td>
                      <td className="ms-num whitespace-nowrap py-2 text-right font-semibold">
                        {formatDelta(row.metric, row.delta)}
                        {improvement !== null && (
                          <span className="sr-only">{improvement ? " (melhor)" : " (pior)"}</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="mt-2 flex flex-wrap gap-x-6">
            <button type="button" onClick={onPin} className={actionClass}>
              Substituir a base pelo cenário atual
            </button>
            <button type="button" onClick={onClear} className={actionClass}>
              Remover comparação
            </button>
          </div>
        </>
      )}
    </section>
  );
}
