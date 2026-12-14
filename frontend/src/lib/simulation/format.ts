// pt-BR / BRL presentation helpers (A.6: Intl.NumberFormat("pt-BR"), percent with one decimal).

const currency = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  maximumFractionDigits: 0,
});

const currencyCents = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const compactCurrency = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  notation: "compact",
  maximumFractionDigits: 1,
});

const percent = new Intl.NumberFormat("pt-BR", {
  style: "percent",
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

const integer = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });

const monthShort = new Intl.DateTimeFormat("pt-BR", { month: "short", year: "2-digit" });
const monthLong = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" });

export const formatCurrency = (value: number) => currency.format(value);
/** Unit prices: keeps up to two decimals ("R$ 150,5"). */
export const formatCurrencyCents = (value: number) => currencyCents.format(value);
/** Differences: "+R$ 1.200", "-R$ 300", "R$ 0". */
export const formatSignedCurrency = (value: number) => {
  // Rounded to whole reais first so -0,30 prints "R$ 0", not "-R$ 0".
  const reais = Math.round(value) || 0;
  return reais > 0 ? `+${currency.format(reais)}` : currency.format(reais);
};
/** Risk index difference (0–1 scale) in points of 100: 0.125 → "+13 pts". */
export const formatSignedPoints = (value: number) => {
  // `|| 0` turns a rounded -0 into 0, so a tiny drop never prints "-0 pts".
  const points = Math.round(value * 100) || 0;
  return `${points > 0 ? "+" : ""}${integer.format(points)} pts`;
};
export const formatCompactCurrency =(value: number) => compactCurrency.format(value);
/** 0.084 → "8,4%" */
export const formatPercent = (value: number) => percent.format(value);
export const formatInteger = (value: number) => integer.format(value);
/** "out. de 26" → "out. 26" */
export const formatMonthShort = (date: Date) => monthShort.format(date).replace(" de ", " ");
export const formatMonthLong = (date: Date) => monthLong.format(date);

/** Plain number for an editable field: comma decimals, no thousands separators. */
export function formatEditable(value: number, maxFractionDigits: number): string {
  return new Intl.NumberFormat("pt-BR", {
    maximumFractionDigits: maxFractionDigits,
    useGrouping: false,
  }).format(value);
}
