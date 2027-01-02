import Link from "next/link";
import type { ReactNode } from "react";

export default function SiteHeader({
  right,
}: {
  right?: ReactNode;
}) {
  return (
    <>
      <div className="banner">OneTap Atelier. No social passwords. Public fields show their source and date.</div>
      <header className="header">
        <div className="header-inner">
          <Link className="wordmark" href="/">
            OneTap Atelier
          </Link>
          <div>{right ?? <Link className="quiet" href="/login">Log in</Link>}</div>
        </div>
      </header>
    </>
  );
}
