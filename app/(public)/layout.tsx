"use client";

import { Suspense, useState } from "react";
import { PublicFooter } from "@/components/layout/public-footer";
import { PublicHeader } from "@/components/layout/public-header";
import { QuoteDrawer } from "@/components/public/quote-drawer";
import { CommandPalette } from "@/components/shared/command-palette";
import { ScrollToTop } from "@/components/shared/scroll-to-top";
import { ShortlistProvider } from "@/lib/shortlist";

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [commandOpen, setCommandOpen] = useState(false);

  return (
    <ShortlistProvider>
      <div className="flex min-h-screen flex-col bg-background">
        <Suspense fallback={<div className="h-16 border-b border-border bg-card" />}>
          <PublicHeader onOpenSearch={() => setCommandOpen(true)} />
        </Suspense>
        <main className="flex-1">{children}</main>
        <PublicFooter />
        <QuoteDrawer />
        <CommandPalette open={commandOpen} onOpenChange={setCommandOpen} />
        <ScrollToTop />
      </div>
    </ShortlistProvider>
  );
}
