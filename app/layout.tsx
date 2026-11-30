import type { Metadata } from "next";
import { Toaster } from "sonner";
import { Shell } from "@/components/shell";
import { currentAccess } from "@/lib/access";
import { copy } from "@/lib/copy";
import "@fontsource/outfit/latin-400.css";
import "@fontsource/outfit/latin-500.css";
import "@fontsource/outfit/latin-600.css";
import "@fontsource/fraunces/latin-500.css";
import "@fontsource/fraunces/latin-600.css";
import "@fontsource/fraunces/latin-700.css";
import "./globals.css";

const appUrl = process.env.APP_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: copy.product,
    template: `%s · ${copy.studio.split(" ")[0]}`,
  },
  description: copy.lede,
  openGraph: {
    title: copy.product,
    description: copy.lede,
    type: "website",
    siteName: copy.studio,
  },
  robots: { index: true, follow: true },
};

export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const access = await currentAccess();
  return (
    <html lang="en">
      <body className="font-sans antialiased">
        <a className="skip" href="#content">
          {copy.skip}
        </a>
        <Shell access={access}>{children}</Shell>
        <Toaster position="bottom-right" toastOptions={{ duration: 3200 }} />
      </body>
    </html>
  );
}
