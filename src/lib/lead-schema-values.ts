// Apart from the schema, so that the forms can list the options without loading Zod.
export const SERVICES = [
  "custom-software",
  "it-consulting",
  "developer-talent",
  "cloud-infrastructure",
  "product-design",
  "maintenance-support",
  "unsure",
] as const;
export const BUDGETS = [
  "under-15m",
  "15m-50m",
  "50m-150m",
  "150m-500m",
  "over-500m",
  "unsure",
] as const;
export const PRODUCTS = ["xyn-erp", "xyn-pos"] as const;
