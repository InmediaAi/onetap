import Link from "next/link";
import type { ReactNode } from "react";
import HeaderAuth from "./HeaderAuth";

export default function SiteHeader({
  right,
}: {
  right?: ReactNode;
}) {
  return (
    <>
      <header className="header">
        <div className="header-inner">
          <Link className="wordmark" href="/">
            OneTap Atelier
          </Link>
          <div>{right ?? <HeaderAuth />}</div>
        </div>
      </header>
    </>
  );
}
