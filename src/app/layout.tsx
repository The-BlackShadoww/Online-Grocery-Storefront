import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { CartLoader } from "@/components/CartLoader";
import { OfflineBanner } from "@/components/OfflineBanner";
import { ServiceWorker } from "@/components/ServiceWorker";
import "./globals.css";

export const metadata: Metadata = {
  // Pages can set their own title, e.g. "Checkout · Dhaka Grocery".
  title: { default: "Dhaka Grocery", template: "%s · Dhaka Grocery" },
  description: "Fresh groceries delivered across Dhaka. Order in under a minute.",
};

export const viewport: Viewport = {
  // Colours the phone's browser bar in our brand green.
  themeColor: "#15803d",
};

// No custom font is loaded: Tailwind's default font stack uses the
// phone's own system font, so there is nothing extra to download.
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      {/* Browser extensions (like ColorZilla) add attributes to <body> before
          React starts. This stops the false warning, for this one tag only. */}
      <body className="bg-white text-gray-900 antialiased" suppressHydrationWarning>
        <header className="border-b border-gray-200">
          <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
            <Link href="/" className="text-lg font-bold text-green-700">
              Dhaka Grocery
            </Link>
            <Link href="/orders" className="py-2 font-medium text-gray-700 hover:text-green-700">
              My Orders
            </Link>
          </div>
        </header>
        <OfflineBanner />
        {children}
        <CartLoader />
        <ServiceWorker />
      </body>
    </html>
  );
}
