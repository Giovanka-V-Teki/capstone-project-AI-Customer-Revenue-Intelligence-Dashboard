export function formatCount(value) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) {
    return "Data Not Available";
  }
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(
    Number(value),
  );
}

export function formatCurrency(value) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) {
    return "Data Not Available";
  }
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value));
}

export function formatPercent(value) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) {
    return "Data Not Available";
  }
  return `${(Number(value) * 100).toFixed(1)}%`;
}
