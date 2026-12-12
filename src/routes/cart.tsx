import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Minus, Plus, Trash2, ShoppingBag } from "lucide-react";
import { SiteLayout } from "@/components/site/SiteLayout";
import { useCart } from "@/context/CartContext";
import { inr } from "@/lib/format";
import { settingsQuery } from "@/lib/queries";

export const Route = createFileRoute("/cart")({
  head: () => ({
    meta: [
      { title: "Your Cart | New Mom's Pizza" },
      {
        name: "description",
        content: "Review your order, update quantities and checkout with cash on delivery in ₹.",
      },
      { property: "og:title", content: "Your Cart | New Mom's Pizza" },
      { property: "og:description", content: "Review your order before checkout." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CartPage,
});

function CartPage() {
  const { items, setQuantity, removeItem, itemsTotal } = useCart();
  const { data: settings } = useQuery(settingsQuery);

  const freeAbove = Number(settings?.free_delivery_above ?? 499);
  const baseFee = Number(settings?.delivery_fee ?? 39);
  const deliveryFee = itemsTotal >= freeAbove ? 0 : baseFee;
  const minOrder = Number(settings?.min_order_amount ?? 99);

  if (items.length === 0) {
    return (
      <SiteLayout>
        <div className="mx-auto max-w-3xl px-4 py-24 text-center">
          <ShoppingBag className="mx-auto h-12 w-12 text-muted-foreground" />
          <h1 className="mt-6 font-display text-3xl">Your cart is empty</h1>
          <p className="mt-2 text-muted-foreground">Let's fix that with something cheesy.</p>
          <Link
            to="/menu"
            className="mt-8 inline-flex h-12 items-center rounded-full bg-primary px-7 font-semibold text-primary-foreground"
          >
            Browse the menu
          </Link>
        </div>
      </SiteLayout>
    );
  }

  return (
    <SiteLayout>
      <div className="mx-auto max-w-5xl px-4 py-10">
        <h1 className="font-display text-4xl">Your cart</h1>

        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_320px]">
          <div className="space-y-4">
            {items.map((item) => (
              <div key={item.key} className="surface-card flex gap-4 p-4">
                <img
                  src={item.image}
                  alt={item.name}
                  loading="lazy"
                  width={160}
                  height={160}
                  className="h-24 w-24 shrink-0 rounded-lg object-cover"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="font-display text-lg leading-tight">{item.name}</h2>
                    <button
                      type="button"
                      aria-label={`Remove ${item.name}`}
                      onClick={() => removeItem(item.key)}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  {item.options.length > 0 && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      {item.options.map((o) => o.name).join(" · ")}
                    </p>
                  )}
                  {item.instructions && (
                    <p className="mt-1 text-xs text-primary">Note: {item.instructions}</p>
                  )}
                  <div className="mt-3 flex items-center justify-between">
                    <div className="inline-flex h-9 items-center rounded-full border border-input">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        onClick={() => setQuantity(item.key, item.quantity - 1)}
                        className="grid h-9 w-9 place-items-center"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-7 text-center text-sm font-semibold">{item.quantity}</span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        onClick={() => setQuantity(item.key, item.quantity + 1)}
                        className="grid h-9 w-9 place-items-center"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <span className="font-display text-lg">{inr(item.unitPrice * item.quantity)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <aside className="surface-card h-fit p-5 lg:sticky lg:top-24">
            <h2 className="font-display text-xl">Bill summary</h2>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Item total</dt>
                <dd>{inr(itemsTotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Delivery fee</dt>
                <dd>{deliveryFee === 0 ? "FREE" : inr(deliveryFee)}</dd>
              </div>
              <div className="mt-3 flex justify-between border-t border-border pt-3 font-display text-lg">
                <dt>To pay</dt>
                <dd>{inr(itemsTotal + deliveryFee)}</dd>
              </div>
            </dl>
            {itemsTotal < freeAbove && (
              <p className="mt-3 rounded-lg bg-accent/20 p-3 text-xs">
                Add {inr(freeAbove - itemsTotal)} more for free delivery.
              </p>
            )}
            {itemsTotal < minOrder ? (
              <p className="mt-4 text-sm text-destructive">
                Minimum order value is {inr(minOrder)}.
              </p>
            ) : (
              <Link
                to="/checkout"
                className="mt-5 flex h-12 items-center justify-center rounded-full bg-primary font-semibold text-primary-foreground"
              >
                Proceed to checkout
              </Link>
            )}
            <Link
              to="/menu"
              className="mt-3 flex h-11 items-center justify-center rounded-full border border-input text-sm font-medium"
            >
              Add more items
            </Link>
          </aside>
        </div>
      </div>
    </SiteLayout>
  );
}
