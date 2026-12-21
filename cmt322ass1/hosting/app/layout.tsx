import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MutiaLine Hub",
  description: "Mutiara Line community services and feedback management.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
