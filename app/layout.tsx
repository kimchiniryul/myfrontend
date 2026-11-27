import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "MellowBoard",
  description: "Share sweet moments & cozy chats on MellowBoard",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <header className="w-full border-b-2 border-border bg-white">
          <div className="mx-auto flex h-14 max-w-4xl items-center justify-between px-6">
            <Link
              href="/"
              className="rounded-full bg-secondary px-3.5 py-1 text-sm font-bold text-foreground transition-transform hover:scale-105"
            >
              🍯 MellowBoard
            </Link>

            <nav className="flex items-center gap-4 text-sm font-semibold">
              <Link href="/" className="hover:underline">
                Home
              </Link>
              <Link href="/dashboard" className="hover:underline">
                Dashboard
              </Link>
              <Link
                href="/login"
                className="rounded-full bg-primary px-4 py-1 text-primary-foreground transition-transform hover:scale-105"
              >
                Login ✨
              </Link>
            </nav>
          </div>
        </header>

        <div className="flex-1 flex flex-col">{children}</div>

        <footer className="border-t border-border bg-white py-4 text-center text-xs text-muted-foreground">
          Made with 💛 &bull; MellowBboard
        </footer>
      </body>
    </html>
  );
}