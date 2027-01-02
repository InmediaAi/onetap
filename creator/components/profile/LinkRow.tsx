import { linkLabel } from "@/lib/links";
import type { SocialLink } from "@/lib/types";
import LinkIcon from "./LinkIcons";

export default function LinkRow({
  links,
  tone = "light",
}: {
  links: SocialLink[];
  tone?: "light" | "dark";
}) {
  if (!links.length) return null;
  return (
    <div className={`cp-links ${tone === "dark" ? "is-dark" : ""}`}>
      {links.map((link) => (
        <a
          key={`${link.url}-${link.label || link.platform}`}
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
        >
          <LinkIcon platform={link.platform} />
          <span>{linkLabel(link)}</span>
        </a>
      ))}
    </div>
  );
}
