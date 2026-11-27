import Link from "next/link";
import { CONFIG } from "@/lib/config";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center p-6">
      <main className="flex w-full max-w-2xl flex-col items-center gap-6 rounded-3xl border-2 border-border bg-card p-8 text-center shadow-sm sm:p-10">
        <span className="rounded-full border border-border bg-secondary px-3.5 py-1 text-xs font-bold text-secondary-foreground">
          🌼 Welcome to MellowBoard ✨
        </span>

        <h1 className="text-3xl font-extrabold tracking-tight text-foreground">
          Share Sweet Moments &amp; Cozy Chats 🧸
        </h1>

        <p className="max-w-md text-sm leading-6 text-muted-foreground">
          Your warm little corner on the web! Log in to write posts, leave cute
          comments, and hang out safely.
        </p>

        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link href={CONFIG.ROUTES.LOGIN}>
            <Button className="rounded-full px-6 font-bold">Login 🍯</Button>
          </Link>

          <Link href={CONFIG.ROUTES.REGISTER}>
            <Button
              variant="secondary"
              className="rounded-full border border-border px-6 font-bold"
            >
              Register 🌼
            </Button>
          </Link>

          <Link href={CONFIG.ROUTES.DASHBOARD}>
            <Button variant="outline" className="rounded-full px-6 font-bold">
              Dashboard 🌻
            </Button>
          </Link>
        </div>
      </main>
    </div>
  );
}