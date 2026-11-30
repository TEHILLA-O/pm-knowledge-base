import type { Metadata } from "next";
import { Fraunces, Outfit } from "next/font/google";
import { Toaster } from "sonner";
import { Shell } from "@/components/shell";
import { copy } from "@/lib/copy";
import "./globals.css";

const sans = Outfit({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
  weight: ["400", "500", "600"],
});

const display = Fraunces({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  title: {
    default: copy.product,
    template: `%s · ${copy.studio.split(" ")[0]}`,
  },
  description: copy.lede,
};

export const dynamic = "force-dynamic";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${sans.variable} ${display.variable} font-sans antialiased`}>
        <a className="skip" href="#content">
          {copy.skip}
        </a>
        <Shell>{children}</Shell>
        <Toaster position="bottom-right" toastOptions={{ duration: 3200 }} />
      </body>
    </html>
  );
}
