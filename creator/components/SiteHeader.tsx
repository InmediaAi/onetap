import Link from "next/link";
import type { ReactNode } from "react";
import HeaderAuth, { type HeaderSession } from "./HeaderAuth";
import { getSessionUser } from "@/lib/auth";
import { getOwnerProfile } from "@/lib/store";

export default async function SiteHeader({
  right,
}: {
  right?: ReactNode;
}) {
  let initial: HeaderSession = null;
  if (!right) {
    const user = await getSessionUser();
    if (user) {
      const profile = await getOwnerProfile(user.id);
      initial = {
        user: { email: user.email },
        profile: profile ? { slug: profile.slug } : null,
        next: profile ? `/${profile.slug}?edit=1` : "/onboarding",
      };
    } else {
      initial = { user: null, profile: null, next: null };
    }
  }

  return (
    <header className="header">
      <div className="header-inner">
        <Link className="wordmark" href="/">
          OneTap Atelier
        </Link>
        <div>{right ?? <HeaderAuth initial={initial} />}</div>
      </div>
    </header>
  );
}
