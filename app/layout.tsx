import type { Metadata } from "next";
import { Toaster } from "sonner";
import { Shell } from "@/components/shell";
import { copy } from "@/lib/copy";
import "@fontsource/outfit/latin-400.css";
import "@fontsource/outfit/latin-500.css";
import "@fontsource/outfit/latin-600.css";
import "@fontsource/fraunces/latin-500.css";
import "@fontsource/fraunces/latin-600.css";
import "@fontsource/fraunces/latin-700.css";
import "./globals.css";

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
      <body className="font-sans antialiased">
        <a className="skip" href="#content">
          {copy.skip}
        </a>
        <Shell>{children}</Shell>
        <Toaster position="bottom-right" toastOptions={{ duration: 3200 }} />
      </body>
    </html>
  );
}
