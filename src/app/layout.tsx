import type { Metadata, Viewport } from "next";
import "./globals.css";

export const APP_NAME = "Grocery Assistant";

export const metadata: Metadata = {
  title: APP_NAME,
  description: "Pick dinners for two and send one combined grocery list to your Walmart cart.",
  applicationName: APP_NAME,
  appleWebApp: { capable: true, title: "Groceries", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f2f2f7" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
