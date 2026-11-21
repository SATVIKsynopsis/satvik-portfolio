import type { Metadata } from "next";
import { Toaster } from "@/components/blog/ui";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s — Blog admin" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <Toaster />
    </>
  );
}
