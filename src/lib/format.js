/** Display helpers shared by the panels and the comparison charts. */

export function formatNeurons(countInBillions) {
  if (countInBillions == null) return 'n/a';
  if (countInBillions >= 1) return `${trim(countInBillions)} B`;
  if (countInBillions >= 0.001) return `${trim(countInBillions * 1000)} M`;
  return `${trim(countInBillions * 1_000_000)} K`;
}

export function formatMass(grams) {
  if (grams == null) return 'n/a';
  if (grams >= 1000) return `${trim(grams / 1000)} kg`;
  if (grams >= 1) return `${trim(grams)} g`;
  return `${trim(grams * 1000)} mg`;
}

export function formatRatio(value) {
  if (value == null) return 'n/a';
  return `1:${value.toLocaleString('en-US')}`;
}

export function formatYears(years) {
  if (years == null) return 'n/a';
  if (years < 1) return `${Math.round(years * 52)} wks`;
  return `${trim(years)} yrs`;
}

export function formatLatency(ms) {
  if (ms == null) return '—';
  return `${ms} ms`;
}

/** Log-ish scale so a bee and an elephant can share one bar chart. */
export function logScale(value, max) {
  if (!value || value <= 0 || !max) return 0;
  const v = Math.log10(value + 1);
  const m = Math.log10(max + 1);
  return Math.max(2, Math.min(100, (v / m) * 100));
}

function trim(n) {
  if (n >= 100) return Math.round(n).toLocaleString('en-US');
  if (n >= 10) return n.toFixed(n % 1 === 0 ? 0 : 1);
  return n.toFixed(n % 1 === 0 ? 0 : 2).replace(/\.?0+$/, '');
}

export function titleCase(value) {
  return String(value).replace(/(^|\s)\S/g, (c) => c.toUpperCase());
}
