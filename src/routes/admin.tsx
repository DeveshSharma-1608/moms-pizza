import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { ClipboardList, Pizza, Settings as SettingsIcon, Trash2 } from "lucide-react";
import { SiteLayout } from "@/components/site/SiteLayout";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, useIsAdmin } from "@/hooks/useAuth";
import { inr, STATUS_LABELS, formatDateTime } from "@/lib/format";
import { categoriesQuery, productsQuery, settingsQuery } from "@/lib/queries";
import {
  updateOrderStatus,
  saveProduct,
  deleteProduct,
  saveSettings,
} from "@/lib/admin.functions";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Restaurant Dashboard | New Mom's Pizza" },
      {
        name: "description",
        content: "Admin dashboard to manage live orders, the menu and restaurant settings.",
      },
      { property: "og:title", content: "Admin Dashboard | New Mom's Pizza" },
      { property: "og:description", content: "Manage orders, menu and settings." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminPage,
});

const STATUS_FLOW = [
  "pending",
  "accepted",
  "preparing",
  "ready",
  "out_for_delivery",
  "delivered",
] as const;

function AdminPage() {
  const { user, loading } = useAuth();
  const isAdmin = useIsAdmin(user?.id);
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth" });
  }, [loading, user, navigate]);

  if (loading || !user || isAdmin === null) {
    return (
      <SiteLayout>
        <p className="py-24 text-center text-muted-foreground">Checking access…</p>
      </SiteLayout>
    );
  }

  if (!isAdmin) {
    return (
      <SiteLayout>
        <div className="mx-auto max-w-md px-4 py-24 text-center">
          <h1 className="font-display text-3xl">Admin access required</h1>
          <p className="mt-3 text-sm text-muted-foreground">
            This dashboard is for restaurant staff only. Customers can order and track deliveries
            from their account.
          </p>
          <p className="mt-5 text-sm text-muted-foreground">
            Ask the restaurant owner to assign your staff account if you need access.
          </p>
        </div>
      </SiteLayout>
    );
  }

  return <AdminDashboard />;
}

function AdminDashboard() {
  const [tab, setTab] = useState<"orders" | "menu" | "settings">("orders");
  const tabs = [
    { id: "orders" as const, label: "Orders", icon: ClipboardList },
    { id: "menu" as const, label: "Menu", icon: Pizza },
    { id: "settings" as const, label: "Settings", icon: SettingsIcon },
  ];

  return (
    <SiteLayout>
      <div className="mx-auto max-w-6xl px-4 py-10">
        <h1 className="font-display text-4xl">Restaurant dashboard</h1>
        <div className="mt-6 flex gap-2 overflow-x-auto">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold ${
                tab === t.id
                  ? "bg-primary text-primary-foreground"
                  : "border border-input bg-card text-foreground"
              }`}
            >
              <t.icon className="h-4 w-4" /> {t.label}
            </button>
          ))}
        </div>
        {tab === "orders" && <OrdersPanel />}
        {tab === "menu" && <MenuPanel />}
        {tab === "settings" && <SettingsPanel />}
      </div>
    </SiteLayout>
  );
}

function OrdersPanel() {
  const [orders, setOrders] = useState<any[]>([]);
  const [filter, setFilter] = useState<string>("active");
  const setStatus = useServerFn(updateOrderStatus);

  const load = useCallback(async () => {
    const { data } = await supabase
      .from("orders")
      .select("*, order_items(*)")
      .order("created_at", { ascending: false })
      .limit(100);
    setOrders(data ?? []);
  }, []);

  useEffect(() => {
    load();
    const channel = supabase
      .channel("admin-orders")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, (payload) => {
        if (payload.eventType === "INSERT") toast.success("New order received!");
        load();
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [load]);

  const visible = orders.filter((o) =>
    filter === "active"
      ? !["delivered", "cancelled", "rejected"].includes(o.status)
      : filter === "all"
        ? true
        : o.status === filter,
  );

  const revenue = orders
    .filter((o) => o.status === "delivered")
    .reduce((s, o) => s + Number(o.grand_total), 0);

  const advance = async (order: any, status: string) => {
    try {
      await setStatus({ data: { orderId: order.id, status: status as any } });
      toast.success(`Order marked ${STATUS_LABELS[status]}`);
      load();
    } catch {
      toast.error("Could not update the order");
    }
  };

  return (
    <div className="mt-6">
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Total orders" value={String(orders.length)} />
        <Stat
          label="Active now"
          value={String(
            orders.filter((o) => !["delivered", "cancelled", "rejected"].includes(o.status)).length,
          )}
        />
        <Stat label="Delivered revenue" value={inr(revenue)} />
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {["active", "pending", "preparing", "out_for_delivery", "delivered", "all"].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-full px-4 py-2 text-xs font-semibold ${
              filter === f ? "bg-foreground text-background" : "border border-input bg-card"
            }`}
          >
            {f === "all" ? "All" : (STATUS_LABELS[f] ?? "Active")}
          </button>
        ))}
      </div>

      <div className="mt-4 space-y-4">
        {visible.length === 0 && (
          <p className="surface-card p-10 text-center text-muted-foreground">No orders here.</p>
        )}
        {visible.map((o) => {
          const idx = STATUS_FLOW.indexOf(o.status);
          const next = idx >= 0 ? STATUS_FLOW[idx + 1] : undefined;
          return (
            <article key={o.id} className="surface-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-display text-lg">{o.order_number}</p>
                  <p className="text-xs text-muted-foreground">{formatDateTime(o.created_at)}</p>
                  <p className="mt-2 text-sm">
                    {o.customer_name} · {o.customer_phone}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {o.address_line}
                    {o.landmark ? `, near ${o.landmark}` : ""}
                    {o.pincode ? ` - ${o.pincode}` : ""}
                  </p>
                  {o.delivery_notes && (
                    <p className="text-xs text-primary">Note: {o.delivery_notes}</p>
                  )}
                </div>
                <div className="text-right">
                  <span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold">
                    {STATUS_LABELS[o.status] ?? o.status}
                  </span>
                  <p className="mt-2 font-display text-xl">{inr(o.grand_total)}</p>
                  <p className="text-xs uppercase text-muted-foreground">
                    {o.payment_method} · {o.payment_status}
                  </p>
                </div>
              </div>

              <ul className="mt-4 space-y-1 border-t border-border pt-3 text-sm">
                {(o.order_items ?? []).map((i: any) => (
                  <li key={i.id}>
                    <span className="font-semibold">
                      {i.quantity} × {i.product_name}
                    </span>
                    {Array.isArray(i.options) && i.options.length > 0 && (
                      <span className="text-muted-foreground">
                        {" "}
                        ({i.options.map((x: any) => x.name).join(", ")})
                      </span>
                    )}
                    {i.special_instructions && (
                      <span className="text-primary"> — {i.special_instructions}</span>
                    )}
                  </li>
                ))}
              </ul>

              <div className="mt-4 flex flex-wrap gap-2">
                {next && (
                  <button
                    onClick={() => advance(o, next)}
                    className="h-10 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground"
                  >
                    Mark {STATUS_LABELS[next]}
                  </button>
                )}
                {!["delivered", "cancelled", "rejected"].includes(o.status) && (
                  <button
                    onClick={() => advance(o, "cancelled")}
                    className="h-10 rounded-full border border-input px-5 text-sm font-semibold text-destructive"
                  >
                    Cancel order
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="surface-card p-5">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-1 font-display text-2xl">{value}</p>
    </div>
  );
}

const emptyProduct = {
  category_id: "",
  name: "",
  slug: "",
  description: "",
  image_url: "",
  price: 0,
  is_veg: true,
  is_available: true,
  is_featured: false,
  is_best_seller: false,
  is_popular: false,
  sort_order: 0,
};

function MenuPanel() {
  const qc = useQueryClient();
  const { data: categories = [] } = useQuery(categoriesQuery);
  const { data: products = [] } = useQuery(productsQuery);
  const save = useServerFn(saveProduct);
  const remove = useServerFn(deleteProduct);
  const [editing, setEditing] = useState<any | null>(null);

  const form = editing ?? emptyProduct;
  const update = (patch: Record<string, unknown>) => setEditing({ ...form, ...patch });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await save({
        data: {
          id: form.id,
          category_id: form.category_id || null,
          name: form.name,
          slug: form.slug,
          description: form.description ?? "",
          image_url: form.image_url ?? "",
          price: Number(form.price),
          is_veg: !!form.is_veg,
          is_available: !!form.is_available,
          is_featured: !!form.is_featured,
          is_best_seller: !!form.is_best_seller,
          is_popular: !!form.is_popular,
          sort_order: Number(form.sort_order ?? 0),
        },
      });
      toast.success("Menu item saved");
      setEditing(null);
      qc.invalidateQueries({ queryKey: ["products"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save the item");
    }
  };

  const del = async (id: string) => {
    try {
      await remove({ data: { id } });
      toast.success("Item removed");
      qc.invalidateQueries({ queryKey: ["products"] });
    } catch {
      toast.error("Could not delete the item");
    }
  };

  const field =
    "h-11 w-full rounded-xl border border-input bg-card px-3 text-sm outline-none focus:border-primary";

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
      <div className="space-y-2">
        {products.map((p: any) => (
          <div key={p.id} className="surface-card flex items-center justify-between gap-3 p-4">
            <div>
              <p className="font-semibold">
                {p.name}{" "}
                {!p.is_available && (
                  <span className="text-xs text-destructive">(unavailable)</span>
                )}
              </p>
              <p className="text-xs text-muted-foreground">
                {inr(p.price)} · {p.is_veg ? "Veg" : "Non-veg"}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setEditing({ ...p, description: p.description ?? "", image_url: p.image_url ?? "" })}
                className="rounded-full border border-input px-4 py-2 text-xs font-semibold"
              >
                Edit
              </button>
              <button
                aria-label={`Delete ${p.name}`}
                onClick={() => del(p.id)}
                className="text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <form onSubmit={submit} className="surface-card h-fit space-y-3 p-5 lg:sticky lg:top-24">
        <h2 className="font-display text-lg">{form.id ? "Edit item" : "Add a new item"}</h2>
        <select
          className={field}
          value={form.category_id ?? ""}
          onChange={(e) => update({ category_id: e.target.value })}
        >
          <option value="">No category</option>
          {categories.map((c: any) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <input
          required
          className={field}
          placeholder="Item name"
          value={form.name}
          onChange={(e) =>
            update({
              name: e.target.value,
              slug: form.id
                ? form.slug
                : e.target.value
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, "-")
                    .replace(/^-|-$/g, ""),
            })
          }
        />
        <input
          required
          className={field}
          placeholder="slug-like-this"
          value={form.slug}
          onChange={(e) => update({ slug: e.target.value })}
        />
        <textarea
          rows={2}
          className="w-full rounded-xl border border-input bg-card p-3 text-sm outline-none focus:border-primary"
          placeholder="Description"
          value={form.description ?? ""}
          onChange={(e) => update({ description: e.target.value })}
        />
        <input
          className={field}
          placeholder="Image URL (optional)"
          value={form.image_url ?? ""}
          onChange={(e) => update({ image_url: e.target.value })}
        />
        <input
          required
          type="number"
          min={0}
          className={field}
          placeholder="Price in ₹"
          value={form.price}
          onChange={(e) => update({ price: e.target.value })}
        />
        <div className="grid grid-cols-2 gap-2 text-sm">
          {[
            ["is_veg", "Vegetarian"],
            ["is_available", "Available"],
            ["is_featured", "Featured"],
            ["is_best_seller", "Best seller"],
            ["is_popular", "Popular"],
          ].map(([key, label]) => (
            <label key={key} className="flex items-center gap-2">
              <input
                type="checkbox"
                className="h-4 w-4 accent-[oklch(0.56_0.19_27)]"
                checked={!!form[key as keyof typeof form]}
                onChange={(e) => update({ [key]: e.target.checked })}
              />
              {label}
            </label>
          ))}
        </div>
        <div className="flex gap-2">
          <button className="h-11 flex-1 rounded-full bg-primary font-semibold text-primary-foreground">
            Save item
          </button>
          {editing && (
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="h-11 rounded-full border border-input px-5 text-sm font-semibold"
            >
              Cancel
            </button>
          )}
        </div>
      </form>
    </div>
  );
}

function SettingsPanel() {
  const qc = useQueryClient();
  const { data } = useQuery(settingsQuery);
  const save = useServerFn(saveSettings);
  const [form, setForm] = useState<any | null>(null);

  useEffect(() => {
    if (data && !form) setForm({ ...data });
  }, [data, form]);

  if (!form) return <p className="mt-6 text-muted-foreground">Loading settings…</p>;

  const set = (patch: Record<string, unknown>) => setForm({ ...form, ...patch });
  const text = (k: string) => form[k] ?? "";

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await save({
        data: {
          restaurant_name: form.restaurant_name,
          tagline: text("tagline"),
          logo_url: text("logo_url"),
          phone: text("phone"),
          whatsapp: text("whatsapp"),
          email: text("email"),
          address: text("address"),
          opening_hours: text("opening_hours"),
          delivery_fee: Number(form.delivery_fee),
          free_delivery_above: Number(form.free_delivery_above),
          delivery_radius_km: Number(form.delivery_radius_km),
          min_order_amount: Number(form.min_order_amount),
          maps_embed_url: text("maps_embed_url"),
          maps_link: text("maps_link"),
          instagram_url: text("instagram_url"),
          facebook_url: text("facebook_url"),
          twitter_url: text("twitter_url"),
          is_accepting_orders: !!form.is_accepting_orders,
        },
      });
      toast.success("Settings saved");
      qc.invalidateQueries({ queryKey: ["settings"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save settings");
    }
  };

  const field =
    "h-11 w-full rounded-xl border border-input bg-card px-3 text-sm outline-none focus:border-primary";

  const textFields: [string, string][] = [
    ["restaurant_name", "Restaurant name"],
    ["tagline", "Tagline"],
    ["phone", "Phone"],
    ["whatsapp", "WhatsApp number"],
    ["email", "Email"],
    ["opening_hours", "Opening hours"],
    ["maps_link", "Google Maps link"],
    ["maps_embed_url", "Google Maps embed URL"],
    ["instagram_url", "Instagram URL"],
    ["facebook_url", "Facebook URL"],
    ["twitter_url", "X / Twitter URL"],
  ];

  const numberFields: [string, string][] = [
    ["delivery_fee", "Delivery fee (₹)"],
    ["free_delivery_above", "Free delivery above (₹)"],
    ["min_order_amount", "Minimum order (₹)"],
    ["delivery_radius_km", "Delivery radius (km)"],
  ];

  return (
    <form onSubmit={submit} className="surface-card mt-6 max-w-3xl space-y-4 p-6">
      <label className="flex items-center gap-3 rounded-xl bg-secondary/60 p-4 text-sm font-semibold">
        <input
          type="checkbox"
          className="h-4 w-4 accent-[oklch(0.56_0.19_27)]"
          checked={!!form.is_accepting_orders}
          onChange={(e) => set({ is_accepting_orders: e.target.checked })}
        />
        Accepting online orders
      </label>

      <div className="grid gap-3 sm:grid-cols-2">
        {textFields.map(([key, label]) => (
          <label key={key} className="text-sm">
            <span className="text-muted-foreground">{label}</span>
            <input
              className={`${field} mt-1`}
              value={text(key)}
              onChange={(e) => set({ [key]: e.target.value })}
            />
          </label>
        ))}
        {numberFields.map(([key, label]) => (
          <label key={key} className="text-sm">
            <span className="text-muted-foreground">{label}</span>
            <input
              type="number"
              min={0}
              className={`${field} mt-1`}
              value={form[key] ?? 0}
              onChange={(e) => set({ [key]: e.target.value })}
            />
          </label>
        ))}
      </div>

      <label className="block text-sm">
        <span className="text-muted-foreground">Address</span>
        <textarea
          rows={2}
          className="mt-1 w-full rounded-xl border border-input bg-card p-3 text-sm outline-none focus:border-primary"
          value={text("address")}
          onChange={(e) => set({ address: e.target.value })}
        />
      </label>

      <button className="h-12 rounded-full bg-primary px-8 font-semibold text-primary-foreground">
        Save settings
      </button>
    </form>
  );
}
