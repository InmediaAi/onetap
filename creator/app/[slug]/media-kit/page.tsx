import { notFound } from "next/navigation";
import SiteHeader from "@/components/SiteHeader";
import { formatPrice } from "@/lib/format";
import { getPublicProfile } from "@/lib/store";

export default async function MediaKitPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { profile } = await getPublicProfile(slug);
  if (!profile) notFound();
  const services = profile.sectionVisibility.services === false
    ? []
    : profile.services.filter((item) => item.visible !== false && item.rateVisibility !== "hidden");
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
      {profile.brands.length ? (
        <section className="section">
          <h2>Past brands</h2>
          <p>{profile.brands.join(" · ")}</p>
        </section>
      ) : null}
      {services.length ? (
        <section className="section">
          <h2>Deliverables</h2>
          {profile.ratesHidden ? <p>Rates on request</p> : null}
          {services.map((item) => (
            <p key={item.id}>
              {item.name}
              {item.format ? ` · ${item.format}` : ""}
              {" · "}
              {!profile.ratesHidden && item.rateVisibility === "show_price" ? formatPrice(item.startingPrice, item.currency) : "Rates on request"}
            </p>
          ))}
        </section>
      ) : null}
      <p style={{ marginTop: 24 }}>
        <a className="quiet" href={`/${profile.slug}`} style={{ borderBottom: "1px solid currentColor", paddingBottom: 2 }}>Open the profile</a>
      </p>
    </main>
    </>
  );
}
