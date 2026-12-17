import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "Hospitality OS | Discover your stay",
  description: "Discover and book your next stay.",
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
