import SiteHeader from "@/components/SiteHeader";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="wrap" style={{ padding: "64px 20px" }}>
        <h1>This page is not published</h1>
        <p className="source">The link may have changed, or the creator has not published yet.</p>
        <p style={{ marginTop: 24 }}>
          <a className="quiet" href="/" style={{ borderBottom: "1px solid currentColor", paddingBottom: 2 }}>Back to the start</a>
        </p>
      </main>
    </>
  );
}
