import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Instagram, Facebook, Phone, Mail, MapPin, Clock, MessageCircle } from "lucide-react";
import { settingsQuery } from "@/lib/queries";

export function Footer() {
  const { data: s } = useQuery(settingsQuery);

  return (
    <footer className="mt-20 bg-ink text-ink-foreground">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <h3 className="font-display text-xl">{s?.restaurant_name ?? "New Mom's Pizza"}</h3>
          <p className="mt-3 text-sm text-ink-foreground/70">{s?.tagline}</p>
          <div className="mt-4 flex gap-3">
            {s?.instagram_url && (
              <a
                href={s.instagram_url}
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
                className="grid h-9 w-9 place-items-center rounded-full bg-ink-foreground/10 transition-colors hover:bg-primary"
              >
                <Instagram className="h-4 w-4" />
              </a>
            )}
            {s?.facebook_url && (
              <a
                href={s.facebook_url}
                target="_blank"
                rel="noreferrer"
                aria-label="Facebook"
                className="grid h-9 w-9 place-items-center rounded-full bg-ink-foreground/10 transition-colors hover:bg-primary"
              >
                <Facebook className="h-4 w-4" />
              </a>
            )}
          </div>
        </div>

        <div>
          <h4 className="text-sm font-semibold tracking-wide uppercase">Explore</h4>
          <ul className="mt-4 space-y-2 text-sm text-ink-foreground/75">
            <li>
              <Link to="/menu">Full menu</Link>
            </li>
            <li>
              <Link to="/cart">Your cart</Link>
            </li>
            <li>
              <Link to="/account">Order history</Link>
            </li>
            <li>
              <Link to="/admin">Restaurant admin</Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-semibold tracking-wide uppercase">Reach us</h4>
          <ul className="mt-4 space-y-3 text-sm text-ink-foreground/75">
            {s?.phone && (
              <li className="flex gap-2">
                <Phone className="h-4 w-4 shrink-0" />
                <a href={`tel:${s.phone}`}>{s.phone}</a>
              </li>
            )}
            {s?.whatsapp && (
              <li className="flex gap-2">
                <MessageCircle className="h-4 w-4 shrink-0" />
                <a href={`https://wa.me/${s.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noreferrer">
                  WhatsApp: {s.whatsapp}
                </a>
              </li>
            )}
            {s?.email && (
              <li className="flex gap-2">
                <Mail className="h-4 w-4 shrink-0" />
                <a href={`mailto:${s.email}`}>{s.email}</a>
              </li>
            )}
            {s?.address && (
              <li className="flex gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{s.address}</span>
              </li>
            )}
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-semibold tracking-wide uppercase">Hours</h4>
          <p className="mt-4 flex gap-2 text-sm text-ink-foreground/75">
            <Clock className="mt-0.5 h-4 w-4 shrink-0" />
            {s?.opening_hours}
          </p>
          <p className="mt-3 text-sm text-ink-foreground/60">
            Delivering within {s?.delivery_radius_km ?? 7} km. Cash on delivery available.
          </p>
        </div>
      </div>
      <div className="border-t border-ink-foreground/10 py-5 text-center text-xs text-ink-foreground/50">
        © {new Date().getFullYear()} {s?.restaurant_name ?? "New Mom's Pizza"}. All prices in Indian
        Rupees (₹), inclusive of taxes.
      </div>
    </footer>
  );
}
