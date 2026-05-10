export function formatMoney(amount: number | string | undefined | null): string {
  if (amount === undefined || amount === null) return "$0";
  const num = typeof amount === "string" ? parseFloat(amount) : amount;
  if (isNaN(num)) return "$0";
  return "$" + Math.round(num).toLocaleString("es-AR", { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}
