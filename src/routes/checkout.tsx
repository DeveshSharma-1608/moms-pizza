import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2, Wallet } from "lucide-react";
import { SiteLayout } from "@/components/site/SiteLayout";
import { useCart } from "@/context/CartContext";
import { settingsQuery } from "@/lib/queries";
import { inr } from "@/lib/format";
import { placeOrder } from "@/lib/orders.functions";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/checkout")({
  head: () => ({
    meta: [
      { title: "Checkout | New Mom's Pizza" },
      {
        name: "description",
        content: "Enter your delivery details and place your order with cash on delivery.",
      },
      { property: "og:title", content: "Checkout | New Mom's Pizza" },
      { property: "og:description", content: "Fast checkout with cash on delivery." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CheckoutPage,
});

type SavedAddress = {
  id: string;
  label: string;
  full_name: string | null;
  phone: string | null;
  address_line: string;
  landmark: string | null;
  city: string | null;
  pincode: string | null;
  is_default: boolean;
};

function CheckoutPage() {
  const navigate = useNavigate();
  const { items, itemsTotal, clear } = useCart();
  const { data: settings } = useQuery(settingsQuery);
  const { user, loading: authLoading } = useAuth();
  const submitOrder = useServerFn(placeOrder);

  const [form, setForm] = useState({
    customerName: "",
    customerPhone: "",
    customerEmail: "",
    addressLine: "",
    landmark: "",
    city: "Ghaziabad",
    pincode: "",
    deliveryNotes: "",
    saveAddress: true,
  });
  const [saved, setSaved] = useState<SavedAddress[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const freeAbove = Number(settings?.free_delivery_above ?? 499);
  const baseFee = Number(settings?.delivery_fee ?? 39);
  const deliveryFee = itemsTotal >= freeAbove ? 0 : baseFee;
  const grandTotal = itemsTotal + deliveryFee;

  useEffect(() => {
    // Wait until Supabase has restored an existing session. Redirecting before
    // that finishes causes a signed-in customer to bounce between checkout and
    // the sign-in page on refresh.
    if (!authLoading && !user) {
      sessionStorage.setItem("mmp_after_auth", "/checkout");
      navigate({ to: "/auth" });
    }
  }, [authLoading, user, navigate]);

  useEffect(() => {
    if (!user) return;
    setForm((f) => ({ ...f, customerEmail: f.customerEmail || (user.email ?? "") }));
    supabase
      .from("addresses")
      .select("*")
      .order("is_default", { ascending: false })
      .then(({ data }) => {
        const rows = (data ?? []) as unknown as SavedAddress[];
        setSaved(rows);
        const def = rows.find((r) => r.is_default) ?? rows[0];
        if (def) applyAddress(def);
      });
    supabase
      .from("profiles")
      .select("full_name, phone")
      .eq("id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data)
          setForm((f) => ({
            ...f,
            customerName: f.customerName || (data.full_name ?? ""),
            customerPhone: f.customerPhone || (data.phone ?? ""),
          }));
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const applyAddress = (a: SavedAddress) =>
    setForm((f) => ({
      ...f,
      customerName: a.full_name || f.customerName,
      customerPhone: a.phone || f.customerPhone,
      addressLine: a.address_line,
      landmark: a.landmark ?? "",
      city: a.city ?? "Ghaziabad",
      pincode: a.pincode ?? "",
    }));

  if (authLoading || !user) {
    return (
      <SiteLayout>
        <p className="py-24 text-center text-muted-foreground">Please sign in to continue to checkout…</p>
      </SiteLayout>
    );
  }

  if (items.length === 0) {
    return (
      <SiteLayout>
        <div className="mx-auto max-w-3xl px-4 py-24 text-center">
          <h1 className="font-display text-3xl">Nothing to check out</h1>
          <Link to="/menu" className="mt-6 inline-block font-semibold text-primary">
            Browse the menu
          </Link>
        </div>
      </SiteLayout>
    );
  }

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const result = await submitOrder({
        data: {
          customerName: form.customerName,
          customerPhone: form.customerPhone,
          customerEmail: form.customerEmail,
          addressLine: form.addressLine,
          landmark: form.landmark,
          city: form.city,
          pincode: form.pincode,
          deliveryNotes: form.deliveryNotes,
          paymentMethod: "cod" as const,
          items: items.map((i) => ({
            productId: i.productId,
            quantity: i.quantity,
            optionIds: i.options.map((o) => o.id),
            instructions: i.instructions,
          })),
        },
      });

      if (user && form.saveAddress) {
        await supabase.from("addresses").insert({
          user_id: user.id,
          label: "Home",
          full_name: form.customerName,
          phone: form.customerPhone,
          address_line: form.addressLine,
          landmark: form.landmark || null,
          city: form.city || null,
          pincode: form.pincode || null,
          is_default: saved.length === 0,
        });
      }

      clear();
      toast.success("Order placed! The kitchen is on it.");
      navigate({ to: "/order/$orderNumber", params: { orderNumber: result.orderNumber } });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not place the order. Please try again.";
      setError(message.replace(/^Error:\s*/, ""));
      toast.error("Could not place the order");
    } finally {
      setSubmitting(false);
    }
  };

  const field =
    "h-12 w-full rounded-xl border border-input bg-card px-4 text-sm outline-none focus:border-primary";

  return (
    <SiteLayout>
      <div className="mx-auto max-w-5xl px-4 py-10">
        <h1 className="font-display text-4xl">Checkout</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Your order and delivery updates will appear in your account.
        </p>

        <form onSubmit={onSubmit} className="mt-8 grid gap-8 lg:grid-cols-[1fr_320px]">
          <div className="space-y-6">
            {saved.length > 0 && (
              <section className="surface-card p-5">
                <h2 className="font-display text-lg">Saved addresses</h2>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {saved.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => applyAddress(a)}
                      className="rounded-xl border border-input p-3 text-left text-sm"
                    >
                      <span className="font-semibold">{a.label}</span>
                      <span className="mt-1 block text-muted-foreground">{a.address_line}</span>
                    </button>
                  ))}
                </div>
              </section>
            )}

            <section className="surface-card p-5">
              <h2 className="font-display text-lg">Contact details</h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <input
                  required
                  minLength={2}
                  maxLength={80}
                  className={field}
                  placeholder="Full name *"
                  value={form.customerName}
                  onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                />
                <input
                  required
                  className={field}
                  placeholder="Mobile number *"
                  inputMode="tel"
                  maxLength={14}
                  value={form.customerPhone}
                  onChange={(e) => setForm({ ...form, customerPhone: e.target.value })}
                />
                <input
                  type="email"
                  maxLength={160}
                  className={`${field} sm:col-span-2`}
                  placeholder="Email (for the receipt)"
                  value={form.customerEmail}
                  onChange={(e) => setForm({ ...form, customerEmail: e.target.value })}
                />
              </div>
            </section>

            <section className="surface-card p-5">
              <h2 className="font-display text-lg">Delivery address</h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <textarea
                  required
                  minLength={8}
                  maxLength={300}
                  rows={3}
                  className="w-full rounded-xl border border-input bg-card p-3 text-sm outline-none focus:border-primary sm:col-span-2"
                  placeholder="Flat / house no, building, street, area *"
                  value={form.addressLine}
                  onChange={(e) => setForm({ ...form, addressLine: e.target.value })}
                />
                <input
                  className={field}
                  maxLength={150}
                  placeholder="Landmark"
                  value={form.landmark}
                  onChange={(e) => setForm({ ...form, landmark: e.target.value })}
                />
                <input
                  className={field}
                  maxLength={80}
                  placeholder="City"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                />
                <input
                  className={field}
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="Pincode"
                  value={form.pincode}
                  onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                />
                <input
                  className={field}
                  maxLength={300}
                  placeholder="Delivery notes (gate code, floor…)"
                  value={form.deliveryNotes}
                  onChange={(e) => setForm({ ...form, deliveryNotes: e.target.value })}
                />
              </div>
              {user && (
                <label className="mt-4 flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={form.saveAddress}
                    onChange={(e) => setForm({ ...form, saveAddress: e.target.checked })}
                    className="h-4 w-4 accent-[oklch(0.56_0.19_27)]"
                  />
                  Save this address for next time
                </label>
              )}
            </section>

            <section className="surface-card p-5">
              <h2 className="font-display text-lg">Payment method</h2>
              <label className="mt-4 flex items-center gap-3 rounded-xl border border-primary bg-primary/5 p-4 text-sm">
                <input type="radio" checked readOnly className="h-4 w-4 accent-[oklch(0.56_0.19_27)]" />
                <Wallet className="h-4 w-4 text-primary" />
                <span className="font-semibold">Cash on delivery</span>
              </label>
              <p className="mt-3 text-xs text-muted-foreground">
                UPI, Razorpay and card payments are coming soon.
              </p>
            </section>
          </div>

          <aside className="surface-card h-fit p-5 lg:sticky lg:top-24">
            <h2 className="font-display text-xl">Order summary</h2>
            <ul className="mt-4 space-y-3 text-sm">
              {items.map((i) => (
                <li key={i.key} className="flex justify-between gap-3">
                  <span className="text-muted-foreground">
                    {i.quantity} × {i.name}
                  </span>
                  <span>{inr(i.unitPrice * i.quantity)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-2 border-t border-border pt-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Item total</dt>
                <dd>{inr(itemsTotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Delivery fee</dt>
                <dd>{deliveryFee === 0 ? "FREE" : inr(deliveryFee)}</dd>
              </div>
              <div className="flex justify-between border-t border-border pt-3 font-display text-lg">
                <dt>To pay (cash)</dt>
                <dd>{inr(grandTotal)}</dd>
              </div>
            </dl>
            {error && <p className="mt-4 text-sm text-destructive">{error}</p>}
            <button
              type="submit"
              disabled={submitting}
              className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary font-semibold text-primary-foreground disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Place order · {inr(grandTotal)}
            </button>
          </aside>
        </form>
      </div>
    </SiteLayout>
  );
}
