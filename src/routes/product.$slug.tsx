import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Minus, Plus, Star, ArrowLeft } from "lucide-react";
import { SiteLayout } from "@/components/site/SiteLayout";
import { categoriesQuery, optionsQuery, productsQuery } from "@/lib/queries";
import type { ProductOption } from "@/lib/queries";
import { imageFor, inr } from "@/lib/format";
import { useCart } from "@/context/CartContext";

export const Route = createFileRoute("/product/$slug")({
  head: ({ params }) => {
    const pretty = params.slug
      .split("-")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");
    return {
      meta: [
        { title: `${pretty} | Order Online | New Mom's Pizza` },
        {
          name: "description",
          content: `Order ${pretty} from New Mom's Pizza. Choose your size, crust, toppings and add-ons. Cash on delivery, prices in ₹.`,
        },
        { property: "og:title", content: `${pretty} | New Mom's Pizza` },
        { property: "og:description", content: `Freshly made ${pretty}, delivered hot.` },
        { property: "og:type", content: "product" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: ProductPage,
});

const INSTRUCTION_PRESETS = ["Extra spicy", "No onion", "Extra crispy", "Less cheese", "Cut in 8 slices"];

function ProductPage() {
  const { slug } = Route.useParams();
  const navigate = useNavigate();
  const { addItem } = useCart();
  const { data: products = [] } = useQuery(productsQuery);
  const { data: categories = [] } = useQuery(categoriesQuery);
  const { data: allOptions = [] } = useQuery(optionsQuery);

  const product = products.find((p) => p.slug === slug);
  const category = categories.find((c) => c.id === product?.category_id);

  const options = useMemo(
    () =>
      allOptions.filter(
        (o) => o.product_id === product?.id || (o.category_slug && o.category_slug === category?.slug),
      ),
    [allOptions, product?.id, category?.slug],
  );

  const groups = useMemo(() => {
    const by = (kind: ProductOption["kind"]) => options.filter((o) => o.kind === kind);
    return { size: by("size"), crust: by("crust"), addon: by("addon"), topping: by("topping") };
  }, [options]);

  const [sizeId, setSizeId] = useState<string | null>(null);
  const [crustId, setCrustId] = useState<string | null>(null);
  const [extras, setExtras] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [instructions, setInstructions] = useState("");

  if (!product) {
    return (
      <SiteLayout>
        <div className="mx-auto max-w-3xl px-4 py-24 text-center">
          <h1 className="font-display text-3xl">Dish not found</h1>
          <Link to="/menu" className="mt-6 inline-block font-semibold text-primary">
            Back to the menu
          </Link>
        </div>
      </SiteLayout>
    );
  }

  const selectedSize = groups.size.find((o) => o.id === (sizeId ?? groups.size.find((s) => s.is_default)?.id));
  const selectedCrust = groups.crust.find(
    (o) => o.id === (crustId ?? groups.crust.find((s) => s.is_default)?.id),
  );
  const selectedExtras = options.filter((o) => extras.includes(o.id));
  const chosen = [selectedSize, selectedCrust, ...selectedExtras].filter(Boolean) as ProductOption[];
  const unitPrice = Number(product.price) + chosen.reduce((s, o) => s + Number(o.extra_price), 0);

  const toggleExtra = (id: string) =>
    setExtras((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const handleAdd = (goToCart: boolean) => {
    if (!product.is_available) return;
    addItem({
      productId: product.id,
      name: product.name,
      slug: product.slug,
      image: imageFor(product.image_url, category?.slug),
      basePrice: Number(product.price),
      unitPrice,
      quantity,
      options: chosen.map((o) => ({
        id: o.id,
        name: o.name,
        kind: o.kind,
        extra_price: Number(o.extra_price),
      })),
      instructions,
    });
    toast.success(`${product.name} added to your cart`);
    if (goToCart) navigate({ to: "/cart" });
  };

  const OptionRow = ({
    option,
    selected,
    onSelect,
    type,
  }: {
    option: ProductOption;
    selected: boolean;
    onSelect: () => void;
    type: "radio" | "checkbox";
  }) => (
    <label
      key={option.id}
      className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-3 text-sm transition-colors ${
        selected ? "border-primary bg-primary/5" : "border-input bg-card"
      }`}
    >
      <span className="flex items-center gap-3">
        <input
          type={type}
          checked={selected}
          onChange={onSelect}
          className="h-4 w-4 accent-[oklch(0.56_0.19_27)]"
        />
        {option.name}
      </span>
      <span className="font-medium text-muted-foreground">
        {Number(option.extra_price) > 0 ? `+ ${inr(option.extra_price)}` : "Free"}
      </span>
    </label>
  );

  return (
    <SiteLayout>
      <div className="mx-auto max-w-6xl px-4 py-8">
        <Link to="/menu" className="inline-flex items-center gap-2 text-sm text-muted-foreground">
          <ArrowLeft className="h-4 w-4" /> Back to menu
        </Link>

        <div className="mt-6 grid gap-10 lg:grid-cols-2">
          <div className="surface-card overflow-hidden">
            <img
              src={imageFor(product.image_url, category?.slug)}
              alt={product.name}
              width={800}
              height={600}
              className="aspect-[4/3] w-full object-cover"
            />
          </div>

          <div>
            <span className="text-xs font-semibold tracking-wide text-primary uppercase">
              {category?.name}
            </span>
            <h1 className="mt-2 font-display text-3xl sm:text-4xl">{product.name}</h1>
            <div className="mt-3 flex items-center gap-3 text-sm">
              <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-3 py-1 font-semibold">
                <Star className="h-3 w-3 fill-current text-accent" /> {product.rating}
              </span>
              <span className={product.is_veg ? "text-success" : "text-destructive"}>
                {product.is_veg ? "Pure veg" : "Contains non-veg"}
              </span>
              {!product.is_available && (
                <span className="font-semibold text-destructive">Currently unavailable</span>
              )}
            </div>
            <p className="mt-4 text-muted-foreground">{product.description}</p>
            <p className="mt-4 font-display text-3xl">{inr(product.price)}</p>

            {groups.size.length > 0 && (
              <section className="mt-8">
                <h2 className="text-sm font-bold tracking-wide uppercase">Choose size</h2>
                <div className="mt-3 grid gap-2 sm:grid-cols-3">
                  {groups.size.map((o) => (
                    <OptionRow
                      key={o.id}
                      option={o}
                      type="radio"
                      selected={selectedSize?.id === o.id}
                      onSelect={() => setSizeId(o.id)}
                    />
                  ))}
                </div>
              </section>
            )}

            {groups.crust.length > 0 && (
              <section className="mt-6">
                <h2 className="text-sm font-bold tracking-wide uppercase">Choose crust</h2>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {groups.crust.map((o) => (
                    <OptionRow
                      key={o.id}
                      option={o}
                      type="radio"
                      selected={selectedCrust?.id === o.id}
                      onSelect={() => setCrustId(o.id)}
                    />
                  ))}
                </div>
              </section>
            )}

            {groups.addon.length > 0 && (
              <section className="mt-6">
                <h2 className="text-sm font-bold tracking-wide uppercase">Add-ons</h2>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {groups.addon.map((o) => (
                    <OptionRow
                      key={o.id}
                      option={o}
                      type="checkbox"
                      selected={extras.includes(o.id)}
                      onSelect={() => toggleExtra(o.id)}
                    />
                  ))}
                </div>
              </section>
            )}

            {groups.topping.length > 0 && (
              <section className="mt-6">
                <h2 className="text-sm font-bold tracking-wide uppercase">Extra toppings</h2>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {groups.topping.map((o) => (
                    <OptionRow
                      key={o.id}
                      option={o}
                      type="checkbox"
                      selected={extras.includes(o.id)}
                      onSelect={() => toggleExtra(o.id)}
                    />
                  ))}
                </div>
              </section>
            )}

            <section className="mt-6">
              <h2 className="text-sm font-bold tracking-wide uppercase">Special instructions</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {INSTRUCTION_PRESETS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() =>
                      setInstructions((prev) =>
                        prev.includes(p) ? prev : [prev, p].filter(Boolean).join(", ").slice(0, 300),
                      )
                    }
                    className="rounded-full border border-input bg-card px-4 py-1.5 text-xs font-medium"
                  >
                    {p}
                  </button>
                ))}
              </div>
              <textarea
                value={instructions}
                onChange={(e) => setInstructions(e.target.value.slice(0, 300))}
                rows={3}
                maxLength={300}
                placeholder="Anything the kitchen should know?"
                className="mt-3 w-full rounded-xl border border-input bg-card p-3 text-sm outline-none focus:border-primary"
              />
            </section>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <div className="inline-flex h-12 items-center rounded-full border border-input bg-card">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="grid h-12 w-12 place-items-center"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-8 text-center font-semibold">{quantity}</span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() => setQuantity((q) => Math.min(30, q + 1))}
                  className="grid h-12 w-12 place-items-center"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <button
                type="button"
                disabled={!product.is_available}
                onClick={() => handleAdd(false)}
                className="h-12 flex-1 rounded-full bg-primary px-6 font-semibold text-primary-foreground disabled:opacity-50"
              >
                Add to cart · {inr(unitPrice * quantity)}
              </button>
              <button
                type="button"
                disabled={!product.is_available}
                onClick={() => handleAdd(true)}
                className="h-12 rounded-full border border-primary px-6 font-semibold text-primary disabled:opacity-50"
              >
                Buy now
              </button>
            </div>
          </div>
        </div>
      </div>
    </SiteLayout>
  );
}
