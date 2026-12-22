import Link from "next/link";
import { Mail, MapPin, Phone, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";

const CATEGORIES = [
  { label: "Syringes", href: "/products?category=syringes" },
  { label: "CSSD Products", href: "/products?category=cssd-products" },
  { label: "Disposable Consumables", href: "/products?category=disposable-consumables" },
  { label: "Hospital Linen", href: "/products?category=hospital-linen" },
  { label: "Surgical Equipment", href: "/products?category=surgical-equipment" },
];

const QUICK_LINKS = [
  { label: "Home", href: "/" },
  { label: "All Products", href: "/products" },
  { label: "PDF Catalogues", href: "/catalogues" },
  { label: "Procurement Enquiry", href: "/contact" },
  { label: "Admin Console", href: "/admin/login" },
];

export function PublicFooter() {
  return (
    <footer className="mt-auto border-t border-border bg-card">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Brand column */}
          <div className="lg:col-span-4">
            <BrandLogo href="/" />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted-foreground">
              ISO 13485 certified B2B medical equipment and sterile consumables
              supplier serving hospitals, healthcare institutions, and
              pharmaceutical procurement teams.
            </p>
            <div className="mt-5 inline-flex items-center gap-2 rounded-md border border-border bg-muted/60 px-3 py-1.5 text-xs font-medium text-foreground">
              <ShieldCheck className="size-3.5 text-primary" />
              ISO 13485:2016 &amp; CE Quality Assured
            </div>
          </div>

          {/* Categories */}
          <div className="lg:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground">
              Product Divisions
            </h3>
            <ul className="mt-4 space-y-2.5">
              {CATEGORIES.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-sm text-muted-foreground transition-colors hover:text-primary"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Links */}
          <div className="lg:col-span-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground">
              Platform
            </h3>
            <ul className="mt-4 space-y-2.5">
              {QUICK_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-sm text-muted-foreground transition-colors hover:text-primary"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div className="lg:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground">
              Procurement Desk
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
              <li className="flex items-start gap-2.5">
                <Mail className="mt-0.5 size-4 shrink-0 text-primary" />
                <span>procurement@equipora.health</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Phone className="mt-0.5 size-4 shrink-0 text-primary" />
                <span className="font-mono text-xs pt-0.5">+1 (312) 555-0180</span>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 size-4 shrink-0 text-primary" />
                <span>
                  420 MedTech Parkway, Suite 300
                  <br />
                  Chicago, IL 60611
                </span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center">
          <p>© 2026 Equipora Medical Supplies. All rights reserved.</p>
          <p className="font-mono">B2B Supply · No Online Checkout · Tender Ready</p>
        </div>
      </div>
    </footer>
  );
}
