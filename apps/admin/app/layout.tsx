import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "Hospitality OS | Management",
  description: "Manage your hospitality operation.",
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
