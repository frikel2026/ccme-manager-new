export type LineInput = {
  quantity: number;
  unitPrice: number;
  vatRate: number;
};

export type TotalsResult = {
  subtotal: number;
  vatAmount: number;
  total: number;
  lines: Array<LineInput & { amountHt: number; vatAmount: number; amountTtc: number }>;
};

export function calculateLineAmounts(line: LineInput) {
  const amountHt = Math.round(line.quantity * line.unitPrice * 100) / 100;
  const vatAmount = Math.round(amountHt * (line.vatRate / 100) * 100) / 100;
  const amountTtc = Math.round((amountHt + vatAmount) * 100) / 100;
  return { amountHt, vatAmount, amountTtc };
}

export function calculateDocumentTotals(
  lines: LineInput[],
  discountAmount = 0,
  stampDuty = 0,
  withholdingTax = 0
): TotalsResult {
  const computed = lines.map((l) => ({ ...l, ...calculateLineAmounts(l) }));
  const subtotal = computed.reduce((s, l) => s + l.amountHt, 0);
  const vatAmount = computed.reduce((s, l) => s + l.vatAmount, 0);
  const total =
    Math.round((subtotal - discountAmount + vatAmount + stampDuty - withholdingTax) * 100) / 100;
  return {
    subtotal: Math.round(subtotal * 100) / 100,
    vatAmount: Math.round(vatAmount * 100) / 100,
    total,
    lines: computed,
  };
}

export function isInvoiceOverdue(dueDate: string | undefined, status: string): boolean {
  if (!dueDate || status === "paid" || status === "cancelled") return false;
  return dueDate < new Date().toISOString().slice(0, 10);
}
