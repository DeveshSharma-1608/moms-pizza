import catPizzas from "@/assets/cat-pizzas.jpg";
import catBurgers from "@/assets/cat-burgers.jpg";
import catFries from "@/assets/cat-fries.jpg";
import catSandwiches from "@/assets/cat-sandwiches.jpg";
import catWraps from "@/assets/cat-wraps.jpg";
import catPasta from "@/assets/cat-pasta.jpg";
import catBeverages from "@/assets/cat-beverages.jpg";
import catDesserts from "@/assets/cat-desserts.jpg";
import catCombos from "@/assets/cat-combos.jpg";

/** Formats a number as Indian Rupees, e.g. 1299 -> ₹1,299 */
export function inr(value: number | string | null | undefined): string {
  const n = Number(value ?? 0);
  return `₹${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(Math.round(n))}`;
}

export const CATEGORY_IMAGES: Record<string, string> = {
  pizzas: catPizzas,
  burgers: catBurgers,
  fries: catFries,
  sandwiches: catSandwiches,
  wraps: catWraps,
  pasta: catPasta,
  beverages: catBeverages,
  desserts: catDesserts,
  combos: catCombos,
};

export function imageFor(imageUrl?: string | null, categorySlug?: string | null): string {
  if (imageUrl) return imageUrl;
  return CATEGORY_IMAGES[categorySlug ?? ""] ?? catPizzas;
}

export const STATUS_LABELS: Record<string, string> = {
  pending: "New order",
  accepted: "Accepted",
  preparing: "Preparing",
  ready: "Ready",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
  rejected: "Rejected",
};

export function formatDateTime(value: string): string {
  return new Date(value).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}
