// Prices in SmartPOS already include VAT, so VAT is the part of the total that belongs to the tax office.
// Example at 16%: K116 total = K100 + K16 VAT.
const round2 = (n: number) => Math.round(n * 100) / 100;

export const DEFAULT_VAT_RATE = 16; // Zambia's standard rate

/** The VAT contained in a VAT-inclusive total. */
export function vatIn(total: number, rate: number | null | undefined): number {
  if (!rate || rate <= 0) return 0;
  return round2((total * rate) / (100 + rate));
}

/** The total without VAT. */
export function excludingVat(total: number, rate: number | null | undefined): number {
  return round2(total - vatIn(total, rate));
}
