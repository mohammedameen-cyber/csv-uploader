export interface StockRow {
  ItemName: string;
  SKU: string;
  Category: string;
  Unit: string;
  "Current Stock": number;
  "Reorder Level": number;
  Status: string;
}

export function validateCsv(headers: string[]): boolean {
  const requiredHeaders = [
    "ItemName",
    "SKU",
    "Category",
    "Unit",
    "Current Stock",
    "Reorder Level",
    "Status"
  ];
  return requiredHeaders.every(h => headers.includes(h));
}
