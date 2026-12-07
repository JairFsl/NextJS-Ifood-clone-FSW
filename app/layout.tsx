import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { CartProvider } from "./_context/cart";
import AuthProvider from "./_providers/auth";
import Cart from "./_components/cart";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXTAUTH_URL ?? "http://localhost:3000"),
  title: { default: "FSW Food", template: "%s | FSW Food" },
  description:
    "Peça comida dos seus restaurantes favoritos: ofertas, avaliações e sacola que acompanha você. Projeto de portfólio com Next.js, Prisma e NextAuth.",
  openGraph: { type: "website", locale: "pt_BR", siteName: "FSW Food" },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body
        className={`overflow-y-scroll [&::-webkit-scrollbar]:hidden ${inter.className}`}
      >
        <AuthProvider>
          <CartProvider>
            <div className="mx-auto w-full max-w-screen-xl">{children}</div>
            <Cart />
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
