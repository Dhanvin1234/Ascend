export const LB_PER_KG = 2.2046226218;

export type Unit = 'kg' | 'lb';

export const kgToLb = (kg: number) => kg * LB_PER_KG;
export const lbToKg = (lb: number) => lb / LB_PER_KG;

/** Convert a stored kg value to the display unit, rounded to 0.1 (and to 0.25 kg / 0.5 lb when close). */
export function toDisplay(kg: number, unit: Unit): number {
  const v = unit === 'kg' ? kg : kgToLb(kg);
  return Math.round(v * 10) / 10;
}

export function fromDisplay(value: number, unit: Unit): number {
  return unit === 'kg' ? value : lbToKg(value);
}

export function formatWeight(kg: number | undefined, unit: Unit, withUnit = true): string {
  if (kg === undefined || Number.isNaN(kg)) return '–';
  const v = toDisplay(kg, unit);
  const s = v.toLocaleString('en-US', { maximumFractionDigits: 1 });
  return withUnit ? `${s} ${unit}` : s;
}
