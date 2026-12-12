import { Link } from "@tanstack/react-router";
import { Star } from "lucide-react";
import { imageFor, inr } from "@/lib/format";
import type { Product } from "@/lib/queries";

export function ProductCard({
  product,
  categorySlug,
}: {
  product: Product;
  categorySlug?: string | null;
}) {
  return (
    <Link
      to="/product/$slug"
      params={{ slug: product.slug }}
      className="group surface-card flex flex-col overflow-hidden transition-shadow hover:shadow-[var(--shadow-lift)]"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        <img
          src={imageFor(product.image_url, categorySlug)}
          alt={product.name}
          loading="lazy"
          width={800}
          height={600}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        {!product.is_available && (
          <span className="absolute inset-0 grid place-items-center bg-ink/65 text-sm font-semibold text-ink-foreground">
            Sold out
          </span>
        )}
        {product.is_best_seller && product.is_available && (
          <span className="absolute top-3 left-3 rounded-full bg-accent px-3 py-1 text-xs font-bold text-accent-foreground">
            Best seller
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-start gap-2">
          <span
            className={`mt-1 grid h-4 w-4 shrink-0 place-items-center border ${
              product.is_veg ? "border-success" : "border-destructive"
            }`}
            aria-label={product.is_veg ? "Vegetarian" : "Non vegetarian"}
          >
            <span
              className={`h-2 w-2 rounded-full ${product.is_veg ? "bg-success" : "bg-destructive"}`}
            />
          </span>
          <h3 className="flex-1 font-display text-base leading-snug font-semibold">{product.name}</h3>
          <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-xs font-semibold">
            <Star className="h-3 w-3 fill-current text-accent" />
            {product.rating}
          </span>
        </div>
        <p className="line-clamp-2 text-sm text-muted-foreground">{product.description}</p>
        <div className="mt-auto flex items-center justify-between pt-2">
          <span className="font-display text-lg font-semibold">{inr(product.price)}</span>
          <span className="rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground">
            Customise & add
          </span>
        </div>
      </div>
    </Link>
  );
}
