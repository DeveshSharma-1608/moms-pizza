import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Star,
  Truck,
  Clock,
  Leaf,
  ShieldCheck,
  ChevronRight,
  MapPin,
  MessageCircle,
  Phone,
  Plus,
  Minus,
} from "lucide-react";
import { useState } from "react";
import heroImage from "@/assets/hero-pizza.jpg";
import { SiteLayout } from "@/components/site/SiteLayout";
import { ProductCard } from "@/components/site/ProductCard";
import { categoriesQuery, productsQuery, reviewsQuery, settingsQuery } from "@/lib/queries";
import { imageFor, inr } from "@/lib/format";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "New Mom's Pizza | Hot Pizza Delivery" },
      {
        name: "description",
        content:
          "Hand-tossed pizzas, burgers, wraps, pasta and combos delivered hot. Order online with cash on delivery. Meals from ₹99.",
      },
      { property: "og:title", content: "New Mom's Pizza | Hot Pizza Delivery" },
      {
        property: "og:description",
        content: "Baked with love, just like mom made it. Order online, pay cash on delivery.",
      },
      { property: "og:type", content: "restaurant" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Restaurant",
          name: "New Mom's Pizza",
          servesCuisine: ["Pizza", "Fast Food", "Italian", "Indian"],
          priceRange: "₹₹",
          currenciesAccepted: "INR",
          paymentAccepted: "Cash on Delivery",
          address: {
            "@type": "PostalAddress",
            addressCountry: "IN",
          },
          openingHours: "Mo-Su 11:00-23:30",
        }),
      },
    ],
  }),
  component: Home,
});

function Home() {
  const { data: products = [] } = useQuery(productsQuery);
  const { data: categories = [] } = useQuery(categoriesQuery);
  const { data: reviews = [] } = useQuery(reviewsQuery);
  const { data: settings } = useQuery(settingsQuery);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const catSlug = (id: string | null) => categories.find((c) => c.id === id)?.slug ?? null;
  const featured = products.filter((p) => p.is_featured).slice(0, 4);
  const bestSellers = products.filter((p) => p.is_best_seller).slice(0, 8);
  const popular = products.filter((p) => p.is_popular).slice(0, 8);
  const freeDeliveryAbove = Number(settings?.free_delivery_above ?? 499);
  const deliveryFee = Number(settings?.delivery_fee ?? 39);
  const minimumOrder = Number(settings?.min_order_amount ?? 99);
  const deliveryRadius = Number(settings?.delivery_radius_km ?? 7);
  const faqs = [
    {
      q: "How long does delivery take?",
      a: "Most orders reach you in 30 to 45 minutes. You will see a live status for your order from accepted to out for delivery.",
    },
    {
      q: "What payment methods do you accept?",
      a: "Cash on delivery is available on every order today. UPI, Razorpay and card payments are being rolled out shortly.",
    },
    {
      q: "Is there a minimum order value?",
      a: `Yes, ${inr(minimumOrder)}. Delivery is free on orders above ${inr(freeDeliveryAbove)}, otherwise a flat ${inr(deliveryFee)} delivery charge applies.`,
    },
    {
      q: "Do you have pure vegetarian options?",
      a: "Absolutely. Veg and non-veg items are prepared on separate counters and clearly marked with the green and red symbols.",
    },
  ];

  return (
    <SiteLayout>
      {/* HERO */}
      <section className="relative isolate overflow-hidden">
        <img
          src={heroImage}
          alt="Freshly baked margherita pizza on a wooden peel"
          width={1600}
          height={1100}
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="hero-overlay absolute inset-0" />
        <div className="relative mx-auto max-w-6xl px-4 py-24 sm:py-32">
          <span className="inline-flex items-center gap-2 rounded-full bg-accent/95 px-4 py-1.5 text-xs font-bold tracking-wide text-accent-foreground uppercase">
            Free delivery above {inr(freeDeliveryAbove)}
          </span>
          <h1 className="mt-6 max-w-2xl font-display text-4xl leading-[1.05] text-ink-foreground sm:text-6xl">
            {settings?.tagline ?? "Baked with love, just like mom made it"}
          </h1>
          <p className="mt-5 max-w-xl text-base text-ink-foreground/80 sm:text-lg">
            Stone-baked pizzas, juicy burgers and comforting pastas delivered hot to your door.
            Meals start at just {inr(minimumOrder)}.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/menu"
              className="inline-flex h-12 items-center gap-2 rounded-full bg-primary px-7 font-semibold text-primary-foreground transition-opacity hover:opacity-90"
            >
              Order now <ChevronRight className="h-4 w-4" />
            </Link>
            {settings?.phone && (
              <a
                href={`tel:${settings.phone}`}
                className="inline-flex h-12 items-center gap-2 rounded-full border border-ink-foreground/30 px-7 font-semibold text-ink-foreground"
              >
                <Phone className="h-4 w-4" /> Call to order
              </a>
            )}
          </div>
          <dl className="mt-12 grid max-w-lg grid-cols-3 gap-4 text-ink-foreground">
            {[
              ["30 min", "Average delivery"],
              ["4.8 ★", "12,000+ ratings"],
              [inr(minimumOrder), "Meals start at"],
            ].map(([value, label]) => (
              <div key={label}>
                <dt className="font-display text-2xl">{value}</dt>
                <dd className="text-xs text-ink-foreground/70">{label}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="font-display text-3xl">Explore the menu</h2>
        <p className="mt-2 text-muted-foreground">Nine categories, one very happy kitchen.</p>
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {categories.map((c) => (
            <Link
              key={c.id}
              to="/menu"
              search={{ category: c.slug }}
              className="group surface-card overflow-hidden"
            >
              <img
                src={imageFor(c.image_url, c.slug)}
                alt={c.name}
                loading="lazy"
                width={800}
                height={600}
                className="h-28 w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <span className="block p-3 text-sm font-semibold">{c.name}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* FEATURED */}
      <section className="bg-secondary/50 py-16">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="font-display text-3xl">Featured this week</h2>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((p) => (
              <ProductCard key={p.id} product={p} categorySlug={catSlug(p.category_id)} />
            ))}
          </div>
        </div>
      </section>

      {/* BEST SELLERS */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="flex items-end justify-between">
          <h2 className="font-display text-3xl">Best sellers</h2>
          <Link to="/menu" className="text-sm font-semibold text-primary">
            View all
          </Link>
        </div>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {bestSellers.map((p) => (
            <ProductCard key={p.id} product={p} categorySlug={catSlug(p.category_id)} />
          ))}
        </div>
      </section>

      {/* POPULAR */}
      <section className="mx-auto max-w-6xl px-4 pb-16">
        <h2 className="font-display text-3xl">Popular dishes</h2>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {popular.map((p) => (
            <ProductCard key={p.id} product={p} categorySlug={catSlug(p.category_id)} />
          ))}
        </div>
      </section>

      {/* WHY CHOOSE US */}
      <section className="bg-ink py-16 text-ink-foreground">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="font-display text-3xl">Why families choose us</h2>
          <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {[
              [Clock, "Always on time", `30-45 minute delivery promise across our ${deliveryRadius} km radius.`],
              [Leaf, "Fresh every day", "Dough proved daily, vegetables sourced each morning."],
              [Truck, "Free delivery", `No delivery charge on orders above ${inr(freeDeliveryAbove)}.`],
              [ShieldCheck, "Hygiene first", "FSSAI certified kitchen with contactless packaging."],
            ].map(([Icon, title, body]) => {
              const I = Icon as typeof Clock;
              return (
                <div key={title as string}>
                  <span className="grid h-11 w-11 place-items-center rounded-full bg-primary">
                    <I className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 text-lg">{title as string}</h3>
                  <p className="mt-2 text-sm text-ink-foreground/70">{body as string}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* REVIEWS */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="font-display text-3xl">What our customers say</h2>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {reviews.map((r: any) => (
            <figure key={r.id} className="surface-card p-6">
              <div className="flex gap-0.5 text-accent">
                {Array.from({ length: r.rating }).map((_, i) => (
                  <Star key={i} className="h-4 w-4 fill-current" />
                ))}
              </div>
              <blockquote className="mt-3 text-sm text-muted-foreground">"{r.comment}"</blockquote>
              <figcaption className="mt-4 text-sm font-semibold">{r.customer_name}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="bg-secondary/50 py-16">
        <div className="mx-auto max-w-3xl px-4">
          <h2 className="font-display text-3xl">Frequently asked questions</h2>
          <div className="mt-8 space-y-3">
            {faqs.map((f, i) => (
              <div key={f.q} className="surface-card overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  className="flex w-full items-center justify-between gap-4 p-5 text-left font-semibold"
                >
                  {f.q}
                  {openFaq === i ? (
                    <Minus className="h-4 w-4 shrink-0" />
                  ) : (
                    <Plus className="h-4 w-4 shrink-0" />
                  )}
                </button>
                {openFaq === i && (
                  <p className="px-5 pb-5 text-sm text-muted-foreground">{f.a}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CONTACT + MAP */}
      <section id="contact" className="mx-auto max-w-6xl px-4 py-16">
        <div className="grid gap-8 lg:grid-cols-2">
          <div>
            <h2 className="font-display text-3xl">Visit or call us</h2>
            <p className="mt-3 text-muted-foreground">{settings?.address}</p>
            <ul className="mt-6 space-y-3 text-sm">
              <li className="flex gap-2">
                <Phone className="h-4 w-4 text-primary" />
                <a href={`tel:${settings?.phone}`}>{settings?.phone}</a>
              </li>
              {settings?.whatsapp && (
                <li className="flex gap-2">
                  <MessageCircle className="h-4 w-4 text-primary" />
                  <a
                    href={`https://wa.me/${settings.whatsapp.replace(/\D/g, "")}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    WhatsApp: {settings.whatsapp}
                  </a>
                </li>
              )}
              <li className="flex gap-2">
                <Clock className="h-4 w-4 text-primary" />
                {settings?.opening_hours}
              </li>
              <li className="flex gap-2">
                <MapPin className="h-4 w-4 text-primary" />
                Delivering within {deliveryRadius} km of our restaurant
              </li>
            </ul>
            {settings?.maps_link && (
              <a
                href={settings.maps_link}
                target="_blank"
                rel="noreferrer"
                className="mt-6 inline-flex h-11 items-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground"
              >
                Open in Google Maps
              </a>
            )}
          </div>
          <div className="surface-card overflow-hidden">
            {settings?.maps_embed_url && (
              <iframe
                title="Restaurant location map"
                src={settings.maps_embed_url}
                loading="lazy"
                className="h-80 w-full border-0"
                referrerPolicy="no-referrer-when-downgrade"
              />
            )}
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}
