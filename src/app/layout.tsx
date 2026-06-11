import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Patent Landscape Intelligence",
  description:
    "AI-powered patent landscape & competitive intelligence platform.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="font-sans antialiased min-h-screen">{children}</body>
    </html>
  );
}
