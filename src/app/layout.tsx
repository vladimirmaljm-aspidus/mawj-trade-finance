import type { Metadata, Viewport } from "next";
import { Ubuntu } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { ServiceWorkerRegister } from "@/components/mbanking/ServiceWorkerRegister";

const ubuntu = Ubuntu({
  variable: "--font-ubuntu",
  subsets: ["latin"],
  weight: ["300", "400", "500", "700"],
});

export const metadata: Metadata = {
  title: "CBI Corporate Banking",
  description:
    "CBI Corporate Banking — commercial banking, trade finance & treasury for authorized signatories. Manage liquidity, transfers, FX, cards and cross-border payments.",
  keywords: [
    "Commercial Bank International",
    "CBI",
    "corporate banking",
    "trade finance",
    "corporate treasury",
    "UAE",
    "Dubai",
  ],
  applicationName: "CBI Corporate Banking",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "CBI Corporate",
  },
  formatDetection: { telephone: false, email: false, address: false },
  icons: {
    icon: [
      { url: "/icons/icon-32.png?v=6", sizes: "32x32", type: "image/png" },
      { url: "/icons/icon-192.png?v=6", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png?v=6", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png?v=6", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#000F32",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="CBI Corporate" />
        <link rel="apple-touch-icon" href="/icons/apple-touch-icon-v6.png" />
        <link rel="apple-touch-icon" sizes="180x180" href="/icons/apple-touch-icon-v6.png" />
        <link rel="apple-touch-icon" sizes="192x192" href="/icons/icon-192-v6.png" />
        <link rel="icon" type="image/png" sizes="192x192" href="/icons/icon-192-v6.png" />
        <link rel="icon" type="image/png" sizes="512x512" href="/icons/icon-512-v6.png" />
      </head>
      <body className={`${ubuntu.variable} antialiased bg-background text-foreground`}>
        {children}
        <Toaster />
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
