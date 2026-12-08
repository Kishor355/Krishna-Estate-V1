import type { Metadata } from "next";
import "./globals.css";
import { RoleProvider } from "@/components/RoleContext";
import { ContactProvider } from "@/components/ContactContext";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const metadata: Metadata = {
  title: "Krishna Estates — interactive plot layouts",
  description:
    "See every plot in a layout, live. Availability, dimensions and site notes — with Krishna brokering every deal.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <RoleProvider>
          <ContactProvider>
            <SiteHeader />
            <main>{children}</main>
            <SiteFooter />
          </ContactProvider>
        </RoleProvider>
      </body>
    </html>
  );
}
