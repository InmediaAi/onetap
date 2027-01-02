import Link from "next/link";
import LandingClient from "@/components/LandingClient";
import SiteHeader from "@/components/SiteHeader";
import { demoFixturesEnabled } from "@/lib/format";
import { isSupabaseConfigured } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const demos = demoFixturesEnabled();
  return (
    <>
      <SiteHeader />
      <main>
        <LandingClient authConfigured={isSupabaseConfigured()} />

        {demos ? (
          <section className="section">
            <div className="wrap">
              <p className="micro">Examples</p>
              <h2>Profiles brands can open</h2>
              <div className="cards" style={{ marginTop: 20 }}>
                <Link className="card" href="/giovana-schmitz">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/demo/gigi/post-06-DgARKKDjdvm.jpg" alt="Giovana Schmitz" />
                  <p className="micro">Sponsored posts · Geneva</p>
                  <h2 style={{ fontSize: 32 }}>Giovana Schmitz</h2>
                </Link>
                <Link className="card" href="/storm">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/demo/storm/portfolio-01-portrait-orange-hair.jpg" alt="Storm" />
                  <p className="micro">UGC · Dallas</p>
                  <h2 style={{ fontSize: 32 }}>Storm</h2>
                </Link>
              </div>
            </div>
          </section>
        ) : null}

        <section className="section">
          <div className="wrap">
            <p className="micro">How it works</p>
            <h2>Three steps</h2>
            <div className="steps" style={{ marginTop: 18 }}>
              <div>
                <p className="micro">1</p>
                <p>Paste the link. The handle is read from the URL.</p>
              </div>
              <div>
                <p className="micro">2</p>
                <p>Claim the draft with email and a password. Finish what public data could not fill.</p>
              </div>
              <div>
                <p className="micro">3</p>
                <p>Publish, then put the link first in your bio.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="section">
          <div className="wrap">
            <p className="micro">Free</p>
            <h2>The public page</h2>
            <p>Profile, portfolio, labelled stats, brief form, and a shareable link.</p>
            <div className="pro">
              <p className="micro">Coming soon</p>
              <h2>Pro · $9/month or $79/year</h2>
              <p>Pitch tracking, views by source, reply templates, custom domain, and stats refresh. No payment is taken.</p>
            </div>
          </div>
        </section>

        <section className="section">
          <div className="wrap">
            <p className="micro">FAQ</p>
            <h2>Straight answers</h2>
            <p>
              <strong>Do you ask for my Instagram password?</strong> No.
            </p>
            <p>
              <strong>Where do numbers come from?</strong> Public fetches show the source and date. Instagram Graph API fields are labelled Public via Instagram Graph API and the date. Anything you type is labelled self-reported.
            </p>
          </div>
        </section>
      </main>
      <footer className="footer">
        <div className="wrap">
          OneTap Atelier. Demo profiles are not affiliated with the creators. <Link href="/login">Log in</Link>
        </div>
      </footer>
    </>
  );
}
