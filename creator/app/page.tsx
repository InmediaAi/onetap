import Link from "next/link";
import LandingClient from "@/components/LandingClient";
import SiteHeader from "@/components/SiteHeader";
import { getLandingCreators } from "@/lib/store";
import { isSupabaseConfigured } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const landing = await getLandingCreators();
  return (
    <>
      <SiteHeader />
      <main className="landing">
        <LandingClient
          authConfigured={isSupabaseConfigured()}
          creators={landing.creators}
          creatorMode={landing.mode}
        />
      </main>
      <footer className="footer">
        <div className="wrap">
          OneTap Atelier. <Link href="/login">Log in</Link>
        </div>
      </footer>
    </>
  );
}
