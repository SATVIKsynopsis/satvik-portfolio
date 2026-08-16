import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Satvik Compiler Lab",
  description: "Satvik Upadhyaya - Compiler Engineering Portfolio",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen w-screen">
        {children}
      </body>
    </html>
  );
}