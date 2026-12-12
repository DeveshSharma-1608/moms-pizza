import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, Clock, MapPin } from "lucide-react";
import { SiteLayout } from "@/components/site/SiteLayout";
import { getOrderByNumber } from "@/lib/orders.functions";
import { inr, STATUS_LABELS } from "@/lib/format";

export const Route = createFileRoute("/order/$orderNumber")({
  head: ({ params }) => ({
    meta: [
      { title: `Order ${params.orderNumber} | New Mom's Pizza` },
      {
        name: "description",
        content: "Your order is confirmed. Track the status and estimated delivery time.",
      },
      { property: "og:title", content: `Order ${params.orderNumber} confirmed` },
      { property: "og:description", content: "Thanks for ordering from New Mom's Pizza." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: OrderPage,
});

function OrderPage() {
  const { orderNumber } = Route.useParams();
  const fetchOrder = useServerFn(getOrderByNumber);
  const { data, isLoading } = useQuery({
    queryKey: ["order", orderNumber],
    queryFn: () => fetchOrder({ data: { orderNumber } }),
    refetchInterval: 30000,
  });

  if (isLoading) {
    return (
      <SiteLayout>
        <p className="py-24 text-center text-muted-foreground">Loading your order…</p>
      </SiteLayout>
    );
  }

  if (!data) {
    return (
      <SiteLayout>
        <div className="mx-auto max-w-3xl px-4 py-24 text-center">
          <h1 className="font-display text-3xl">We couldn't find that order</h1>
          <Link to="/menu" className="mt-6 inline-block font-semibold text-primary">
            Back to the menu
          </Link>
        </div>
      </SiteLayout>
    );
  }

  const order = data as any;

  return (
    <SiteLayout>
      <div className="mx-auto max-w-3xl px-4 py-12">
        <div className="surface-card p-8 text-center">
          <CheckCircle2 className="mx-auto h-14 w-14 text-success" />
          <h1 className="mt-4 font-display text-3xl">Order confirmed!</h1>
          <p className="mt-2 text-muted-foreground">
            Thank you {order.customer_name}. We've started preparing your food.
          </p>
          <p className="mt-6 inline-block rounded-full bg-secondary px-5 py-2 font-display text-lg">
            {order.order_number}
          </p>
          <div className="mt-6 grid gap-4 text-left sm:grid-cols-2">
            <div className="rounded-xl bg-secondary/60 p-4">
              <span className="flex items-center gap-2 text-xs font-semibold uppercase">
                <Clock className="h-4 w-4" /> Estimated delivery
              </span>
              <p className="mt-1 font-display text-xl">{order.estimated_minutes} minutes</p>
            </div>
            <div className="rounded-xl bg-secondary/60 p-4">
              <span className="text-xs font-semibold uppercase">Live status</span>
              <p className="mt-1 font-display text-xl">
                {STATUS_LABELS[order.status] ?? order.status}
              </p>
            </div>
          </div>
        </div>

        <div className="surface-card mt-6 p-6">
          <h2 className="font-display text-xl">Order summary</h2>
          <ul className="mt-4 space-y-4">
            {(order.order_items ?? []).map((item: any) => (
              <li key={item.id} className="flex justify-between gap-4 text-sm">
                <div>
                  <p className="font-semibold">
                    {item.quantity} × {item.product_name}
                  </p>
                  {Array.isArray(item.options) && item.options.length > 0 && (
                    <p className="text-xs text-muted-foreground">
                      {item.options.map((o: any) => o.name).join(" · ")}
                    </p>
                  )}
                  {item.special_instructions && (
                    <p className="text-xs text-primary">Note: {item.special_instructions}</p>
                  )}
                </div>
                <span>{inr(item.line_total)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-6 space-y-2 border-t border-border pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Item total</dt>
              <dd>{inr(order.items_total)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Delivery fee</dt>
              <dd>{Number(order.delivery_fee) === 0 ? "FREE" : inr(order.delivery_fee)}</dd>
            </div>
            <div className="flex justify-between border-t border-border pt-3 font-display text-lg">
              <dt>Pay on delivery (cash)</dt>
              <dd>{inr(order.grand_total)}</dd>
            </div>
          </dl>
        </div>

        <div className="surface-card mt-6 p-6">
          <h2 className="flex items-center gap-2 font-display text-xl">
            <MapPin className="h-5 w-5 text-primary" /> Delivering to
          </h2>
          <p className="mt-3 text-sm text-muted-foreground">
            {order.address_line}
            {order.landmark ? `, near ${order.landmark}` : ""}
            {order.city ? `, ${order.city}` : ""}
            {order.pincode ? ` - ${order.pincode}` : ""}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">{order.customer_phone}</p>
        </div>

        <div className="mt-8 flex justify-center gap-3">
          <Link
            to="/menu"
            className="inline-flex h-12 items-center rounded-full bg-primary px-7 font-semibold text-primary-foreground"
          >
            Order something else
          </Link>
          <Link
            to="/account"
            className="inline-flex h-12 items-center rounded-full border border-input px-7 font-semibold"
          >
            My orders
          </Link>
        </div>
      </div>
    </SiteLayout>
  );
}
