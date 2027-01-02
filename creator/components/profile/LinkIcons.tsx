import type { LinkPlatform } from "@/lib/types";

export default function LinkIcon({ platform }: { platform: LinkPlatform }) {
  const common = { width: 16, height: 16, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.6, "aria-hidden": true as const };
  switch (platform) {
    case "instagram":
      return (
        <svg {...common}>
          <rect x="4" y="4" width="16" height="16" rx="4" />
          <circle cx="12" cy="12" r="3.4" />
          <circle cx="17.2" cy="6.8" r="0.7" fill="currentColor" />
        </svg>
      );
    case "tiktok":
      return (
        <svg {...common}>
          <path d="M14 4v9.2a3.8 3.8 0 1 1-3.2-3.75" />
          <path d="M14 7.2c1.3 1.5 3 2.3 5 2.4" />
        </svg>
      );
    case "youtube":
      return (
        <svg {...common}>
          <rect x="3" y="7" width="18" height="10" rx="3" />
          <path d="M11 10.2 15 12l-4 1.8z" fill="currentColor" stroke="none" />
        </svg>
      );
    case "x":
      return (
        <svg {...common}>
          <path d="M5 5l14 14M19 5 5 19" />
        </svg>
      );
    case "pinterest":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8" />
          <path d="M10 18c.4-2 1.2-5.4 1.2-5.4A2.6 2.6 0 0 1 12 8.6c1.6 0 2.6 1.2 2.6 2.8 0 1.8-1 3.4-2.4 3.4-.7 0-1.2-.5-1.1-1.2" />
        </svg>
      );
    case "linkedin":
      return (
        <svg {...common}>
          <rect x="4" y="4" width="16" height="16" rx="2" />
          <path d="M8 10.5V16M8 8v.2M12 16v-3.4c0-1.3.8-2.1 2-2.1s2 .8 2 2.1V16" />
        </svg>
      );
    case "shopmy":
    case "ltk":
    case "amazon":
      return (
        <svg {...common}>
          <path d="M6 8h12l-1 11H7L6 8z" />
          <path d="M9 8V7a3 3 0 0 1 6 0v1" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8" />
          <path d="M4 12h16M12 4c2.4 2.4 3.6 5.2 3.6 8s-1.2 5.6-3.6 8c-2.4-2.4-3.6-5.2-3.6-8s1.2-5.6 3.6-8z" />
        </svg>
      );
  }
}
