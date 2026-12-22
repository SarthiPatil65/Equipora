import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ConvexClientProvider } from "@/components/shared/convex-client-provider";
import { ThemeProvider } from "@/components/shared/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { EquiporaDataProvider } from "@/lib/store";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Equipora — Clinical-Grade B2B Healthcare Equipment Supplier",
    template: "%s | Equipora",
  },
  description:
    "Precision medical equipment, sterile syringes, CSSD sterilization systems, disposable consumables, hospital linen, and surgical instruments for hospitals, pharmacies, and procurement teams.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem
          disableTransitionOnChange
        >
          <ConvexClientProvider>
            <EquiporaDataProvider>
              {children}
              <Toaster position="bottom-right" richColors closeButton />
            </EquiporaDataProvider>
          </ConvexClientProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
