import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, useCallback } from "react";
import { toast } from "sonner";
import { LogOut, MapPin, Package, User as UserIcon, Trash2 } from "lucide-react";
import { SiteLayout } from "@/components/site/SiteLayout";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { inr, STATUS_LABELS, formatDateTime } from "@/lib/format";

export const Route = createFileRoute("/account")({
  head: () => ({
    meta: [
      { title: "My Account & Orders | New Mom's Pizza" },
      {
        name: "description",
        content: "Manage your profile, saved delivery addresses and view your past pizza orders.",
      },
      { property: "og:title", content: "My Account | New Mom's Pizza" },
      { property: "og:description", content: "Profile, addresses and order history." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AccountPage,
});

type Tab = "orders" | "addresses" | "profile";

function AccountPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>("orders");
  const [orders, setOrders] = useState<any[]>([]);
  const [addresses, setAddresses] = useState<any[]>([]);
  const [profile, setProfile] = useState({ full_name: "", phone: "" });
  const [newAddr, setNewAddr] = useState({
    label: "Home",
    address_line: "",
    landmark: "",
    city: "Ghaziabad",
    pincode: "",
  });

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth" });
  }, [loading, user, navigate]);

  const loadAddresses = useCallback(async () => {
    const { data } = await supabase
      .from("addresses")
      .select("*")
      .order("is_default", { ascending: false });
    setAddresses(data ?? []);
  }, []);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("orders")
      .select("*, order_items(*)")
      .order("created_at", { ascending: false })
      .then(({ data }) => setOrders(data ?? []));
    supabase
      .from("profiles")
      .select("full_name, phone")
      .eq("id", user.id)
      .maybeSingle()
      .then(({ data }) =>
        setProfile({ full_name: data?.full_name ?? "", phone: data?.phone ?? "" }),
      );
    loadAddresses();
  }, [user, loadAddresses]);

  if (loading || !user) {
    return (
      <SiteLayout>
        <p className="py-24 text-center text-muted-foreground">Loading your account…</p>
      </SiteLayout>
    );
  }

  const saveProfile = async () => {
    const { error } = await supabase
      .from("profiles")
      .update({ full_name: profile.full_name, phone: profile.phone })
      .eq("id", user.id);
    if (error) toast.error("Could not save your profile");
    else toast.success("Profile updated");
  };

  const addAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.from("addresses").insert({
      user_id: user.id,
      label: newAddr.label,
      full_name: profile.full_name || null,
      phone: profile.phone || null,
      address_line: newAddr.address_line,
      landmark: newAddr.landmark || null,
      city: newAddr.city || null,
      pincode: newAddr.pincode || null,
      is_default: addresses.length === 0,
    });
    if (error) return toast.error("Could not save the address");
    toast.success("Address saved");
    setNewAddr({ label: "Home", address_line: "", landmark: "", city: "Ghaziabad", pincode: "" });
    loadAddresses();
  };

  const removeAddress = async (id: string) => {
    await supabase.from("addresses").delete().eq("id", id);
    loadAddresses();
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    navigate({ to: "/" });
  };

  const field =
    "h-12 w-full rounded-xl border border-input bg-card px-4 text-sm outline-none focus:border-primary";

  const tabs: { id: Tab; label: string; icon: typeof UserIcon }[] = [
    { id: "orders", label: "Orders", icon: Package },
    { id: "addresses", label: "Addresses", icon: MapPin },
    { id: "profile", label: "Profile", icon: UserIcon },
  ];

  return (
    <SiteLayout>
      <div className="mx-auto max-w-5xl px-4 py-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-4xl">My account</h1>
            <p className="mt-1 text-sm text-muted-foreground">{user.email}</p>
          </div>
          <button
            onClick={signOut}
            className="inline-flex h-11 items-center gap-2 rounded-full border border-input px-5 text-sm font-semibold"
          >
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>

        <div className="mt-6 flex gap-2 overflow-x-auto">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold transition-colors ${
                tab === t.id
                  ? "bg-primary text-primary-foreground"
                  : "border border-input bg-card text-foreground"
              }`}
            >
              <t.icon className="h-4 w-4" /> {t.label}
            </button>
          ))}
        </div>

        {tab === "orders" && (
          <div className="mt-6 space-y-4">
            {orders.length === 0 && (
              <div className="surface-card p-10 text-center">
                <p className="text-muted-foreground">You haven't ordered yet.</p>
                <Link to="/menu" className="mt-4 inline-block font-semibold text-primary">
                  Explore the menu
                </Link>
              </div>
            )}
            {orders.map((o) => (
              <article key={o.id} className="surface-card p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-display text-lg">{o.order_number}</p>
                    <p className="text-xs text-muted-foreground">{formatDateTime(o.created_at)}</p>
                  </div>
                  <span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold">
                    {STATUS_LABELS[o.status] ?? o.status}
                  </span>
                </div>
                <ul className="mt-3 text-sm text-muted-foreground">
                  {(o.order_items ?? []).map((i: any) => (
                    <li key={i.id}>
                      {i.quantity} × {i.product_name}
                    </li>
                  ))}
                </ul>
                <div className="mt-4 flex items-center justify-between">
                  <span className="font-display text-lg">{inr(o.grand_total)}</span>
                  <Link
                    to="/order/$orderNumber"
                    params={{ orderNumber: o.order_number }}
                    className="text-sm font-semibold text-primary"
                  >
                    View details
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}

        {tab === "addresses" && (
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <div className="space-y-3">
              {addresses.map((a) => (
                <div key={a.id} className="surface-card flex items-start justify-between gap-3 p-4">
                  <div>
                    <p className="font-semibold">
                      {a.label}
                      {a.is_default && (
                        <span className="ml-2 rounded-full bg-secondary px-2 py-0.5 text-xs">
                          Default
                        </span>
                      )}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {a.address_line}
                      {a.landmark ? `, near ${a.landmark}` : ""}
                      {a.city ? `, ${a.city}` : ""}
                      {a.pincode ? ` - ${a.pincode}` : ""}
                    </p>
                  </div>
                  <button
                    aria-label="Delete address"
                    onClick={() => removeAddress(a.id)}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
              {addresses.length === 0 && (
                <p className="text-sm text-muted-foreground">No saved addresses yet.</p>
              )}
            </div>
            <form onSubmit={addAddress} className="surface-card space-y-3 p-5">
              <h2 className="font-display text-lg">Add an address</h2>
              <input
                className={field}
                placeholder="Label (Home, Work…)"
                maxLength={30}
                value={newAddr.label}
                onChange={(e) => setNewAddr({ ...newAddr, label: e.target.value })}
              />
              <textarea
                required
                rows={3}
                maxLength={300}
                className="w-full rounded-xl border border-input bg-card p-3 text-sm outline-none focus:border-primary"
                placeholder="Flat / house no, building, street, area"
                value={newAddr.address_line}
                onChange={(e) => setNewAddr({ ...newAddr, address_line: e.target.value })}
              />
              <input
                className={field}
                placeholder="Landmark"
                maxLength={150}
                value={newAddr.landmark}
                onChange={(e) => setNewAddr({ ...newAddr, landmark: e.target.value })}
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  className={field}
                  placeholder="City"
                  maxLength={80}
                  value={newAddr.city}
                  onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })}
                />
                <input
                  className={field}
                  placeholder="Pincode"
                  inputMode="numeric"
                  maxLength={6}
                  value={newAddr.pincode}
                  onChange={(e) => setNewAddr({ ...newAddr, pincode: e.target.value })}
                />
              </div>
              <button className="h-12 w-full rounded-full bg-primary font-semibold text-primary-foreground">
                Save address
              </button>
            </form>
          </div>
        )}

        {tab === "profile" && (
          <div className="surface-card mt-6 max-w-md space-y-3 p-6">
            <h2 className="font-display text-lg">Your details</h2>
            <input
              className={field}
              placeholder="Full name"
              maxLength={80}
              value={profile.full_name}
              onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
            />
            <input
              className={field}
              placeholder="Mobile number"
              inputMode="tel"
              maxLength={14}
              value={profile.phone}
              onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
            />
            <button
              onClick={saveProfile}
              className="h-12 w-full rounded-full bg-primary font-semibold text-primary-foreground"
            >
              Save changes
            </button>
          </div>
        )}
      </div>
    </SiteLayout>
  );
}
