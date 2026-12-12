import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { SiteLayout } from "@/components/site/SiteLayout";
import { ProductCard } from "@/components/site/ProductCard";
import { categoriesQuery, productsQuery } from "@/lib/queries";

type MenuSearch = { category?: string; q?: string };

export const Route = createFileRoute("/menu")({
  validateSearch: (search: Record<string, unknown>): MenuSearch => ({
    category: typeof search.category === "string" ? search.category : undefined,
    q: typeof search.q === "string" ? search.q : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Menu | Pizzas, Burgers, Wraps & Combos | New Mom's Pizza" },
      {
        name: "description",
        content:
          "Browse the full New Mom's Pizza menu — pizzas, burgers, fries, sandwiches, wraps, pasta, beverages, desserts and combos with live prices in ₹.",
      },
      { property: "og:title", content: "Full Menu | New Mom's Pizza" },
      {
        property: "og:description",
        content: "Nine categories of freshly made food, priced from ₹59. Order online in minutes.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MenuPage,
});

function MenuPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data: categories = [] } = useQuery(categoriesQuery);
  const { data: products = [] } = useQuery(productsQuery);
  const [vegOnly, setVegOnly] = useState(false);
  const [query, setQuery] = useState(search.q ?? "");

  const activeCategory = search.category;

  const filtered = useMemo(() => {
    const catId = categories.find((c) => c.slug === activeCategory)?.id;
    return products.filter((p) => {
      if (catId && p.category_id !== catId) return false;
      if (vegOnly && !p.is_veg) return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        if (!p.name.toLowerCase().includes(q) && !(p.description ?? "").toLowerCase().includes(q))
          return false;
      }
      return true;
    });
  }, [products, categories, activeCategory, vegOnly, query]);

  const catSlug = (id: string | null) => categories.find((c) => c.id === id)?.slug ?? null;

  return (
    <SiteLayout>
      <div className="mx-auto max-w-6xl px-4 py-10">
        <h1 className="font-display text-4xl">Our menu</h1>
        <p className="mt-2 text-muted-foreground">
          Everything is made to order. All prices in Indian Rupees (₹).
        </p>

        <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search for pizza, wrap, shake…"
              maxLength={60}
              className="h-12 w-full rounded-full border border-input bg-card pr-4 pl-11 text-sm outline-none focus:border-primary"
            />
          </div>
          <label className="inline-flex h-12 cursor-pointer items-center gap-2 rounded-full border border-input bg-card px-5 text-sm font-medium">
            <input
              type="checkbox"
              checked={vegOnly}
              onChange={(e) => setVegOnly(e.target.checked)}
              className="h-4 w-4 accent-[oklch(0.56_0.14_150)]"
            />
            Veg only
          </label>
        </div>

        <div className="-mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-2">
          <button
            type="button"
            onClick={() => navigate({ search: { category: undefined, q: undefined } })}
            className={`h-10 shrink-0 rounded-full border px-5 text-sm font-medium ${
              !activeCategory
                ? "border-primary bg-primary text-primary-foreground"
                : "border-input bg-card"
            }`}
          >
            All items
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => navigate({ search: { category: c.slug, q: undefined } })}
              className={`h-10 shrink-0 rounded-full border px-5 text-sm font-medium ${
                activeCategory === c.slug
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-input bg-card"
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>

        <p className="mt-6 text-sm text-muted-foreground">{filtered.length} item(s)</p>

        <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {filtered.map((p) => (
            <ProductCard key={p.id} product={p} categorySlug={catSlug(p.category_id)} />
          ))}
        </div>
        {filtered.length === 0 && (
          <p className="py-16 text-center text-muted-foreground">
            Nothing matched that search. Try another dish.
          </p>
        )}
      </div>
    </SiteLayout>
  );
}
