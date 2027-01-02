import { notFound } from "next/navigation";
import SiteHeader from "@/components/SiteHeader";
import { formatPrice, sourceLabel, visibleMetrics } from "@/lib/format";
import { getPublicProfile } from "@/lib/store";

export default async function MediaKitPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { profile } = await getPublicProfile(slug);
  if (!profile) notFound();
  const services = profile.services.filter((item) => item.visible !== false && item.rateVisibility !== "hidden");
  return (
    <>
    <SiteHeader />
    <main className="wrap" style={{ padding: "48px 20px 80px" }}>
      <h1>{profile.displayName}</h1>
      <p className="source">Media kit{profile.isDemo ? " · Illustrative example" : ""}</p>
      {profile.headline ? <p>{profile.headline}</p> : null}
      {profile.location ? <p className="source">{profile.location}</p> : null}
      {profile.intro ? <p>{profile.intro}</p> : null}
      {profile.turnaround ? <p className="source">Turnaround: {profile.turnaround}</p> : null}
      <section className="section">
        <h2>Numbers</h2>
        {visibleMetrics(profile).length === 0 ? <p className="source">No published numbers yet.</p> : null}
        {visibleMetrics(profile).map((metric) => (
          <p key={metric.key}>
            <strong>{metric.value}</strong> · {metric.label}
            <br />
            <span className="source">{sourceLabel(metric.source, metric.asOf, metric.sourceNote)}</span>
          </p>
        ))}
      </section>
      {profile.brands.length ? (
        <section className="section">
          <h2>Past brands</h2>
          <p>{profile.brands.join(" · ")}</p>
        </section>
      ) : null}
      {services.length ? (
        <section className="section">
          <h2>Services</h2>
          {services.map((item) => (
            <p key={item.id}>
              {item.name} · {item.rateVisibility === "show_price" ? formatPrice(item.startingPrice, item.currency) : "Rates on request"}
            </p>
          ))}
        </section>
      ) : null}
      <p className="source">Hidden rates are not included. This page uses the same fields as the public profile.</p>
      <p style={{ marginTop: 24 }}>
        <a className="quiet" href={`/${profile.slug}`} style={{ borderBottom: "1px solid currentColor", paddingBottom: 2 }}>Open the profile</a>
      </p>
    </main>
    </>
  );
}
