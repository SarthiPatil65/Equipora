"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ClipboardList, Minus, Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useShortlist } from "@/lib/shortlist";
import { useEquipora } from "@/lib/store";

export function QuoteDrawer() {
  const { currentBuyer } = useEquipora();
  const { items, drawerOpen, setDrawerOpen, updateQty, removeItem, clear } =
    useShortlist();

  if (!drawerOpen || !currentBuyer) return null;

  const summaryText = items
    .map((i) => `${i.sku} — ${i.name} (Qty: ${i.quantity}x MOQ)`)
    .join(", ");

  const totalQty = items.reduce((sum, i) => sum + i.quantity, 0);
  const volumeText =
    items.length === 1
      ? `${items[0].quantity}x MOQ`
      : `${totalQty}x MOQ (${items.length} items)`;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/25 backdrop-blur-xs transition-opacity"
        onClick={() => setDrawerOpen(false)}
      />
      <aside className="animate-drawer-in relative z-10 flex h-full w-full max-w-md flex-col border-l border-border bg-card shadow-2xl">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-lg bg-secondary text-primary">
              <ClipboardList className="size-4" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                Quote Shortlist
              </h2>
              <p className="text-[11px] text-muted-foreground">
                {items.length} item{items.length === 1 ? "" : "s"} ready for RFQ
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close shortlist drawer"
          >
            <X className="size-4" />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="flex size-12 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                <ClipboardList className="size-6" />
              </div>
              <p className="mt-4 text-sm font-medium text-foreground">
                Your shortlist is empty
              </p>
              <p className="mt-1 max-w-xs text-xs text-muted-foreground">
                Click &ldquo;Add to Quote&rdquo; on any product to bundle items
                into a single procurement enquiry.
              </p>
              <Button
                variant="outline"
                className="mt-5"
                onClick={() => setDrawerOpen(false)}
              >
                Continue Browsing
              </Button>
            </div>
          ) : (
            <ul className="space-y-3">
              {items.map((item) => (
                <li
                  key={item.productId}
                  className="flex items-center gap-3 rounded-xl border border-border/80 bg-background/60 p-3"
                >
                  <div className="relative size-14 shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
                    <Image
                      src={item.image}
                      alt={item.name}
                      fill
                      sizes="56px"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-[10px] text-primary">
                      {item.sku}
                    </p>
                    <p className="truncate text-xs font-medium text-foreground">
                      {item.name}
                    </p>
                    <div className="mt-2 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => updateQty(item.productId, item.quantity - 1)}
                        className="flex size-6 items-center justify-center rounded border border-border bg-card text-foreground hover:bg-muted"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="size-3" />
                      </button>
                      <span className="min-w-[2ch] text-center font-mono text-xs font-medium">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQty(item.productId, item.quantity + 1)}
                        className="flex size-6 items-center justify-center rounded border border-border bg-card text-foreground hover:bg-muted"
                        aria-label="Increase quantity"
                      >
                        <Plus className="size-3" />
                      </button>
                      <span className="text-[10px] text-muted-foreground">
                        × MOQ
                      </span>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => removeItem(item.productId)}
                    className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    aria-label={`Remove ${item.name}`}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <div className="space-y-2.5 border-t border-border bg-muted/30 p-5">
            <Link
              href={`/contact?product=${encodeURIComponent(summaryText)}&volume=${encodeURIComponent(volumeText)}`}
              onClick={() => setDrawerOpen(false)}
              className="block"
            >
              <Button className="h-10 w-full justify-center font-medium">
                Proceed to Enquiry Form
                <ArrowRight className="size-4" />
              </Button>
            </Link>
            <Button
              variant="ghost"
              size="sm"
              onClick={clear}
              className="w-full text-xs text-muted-foreground"
            >
              Clear shortlist
            </Button>
          </div>
        )}
      </aside>
    </div>
  );
}
