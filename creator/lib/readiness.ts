import type { CreatorProfile } from "./types";

export interface ChecklistItem {
  id: string;
  label: string;
  done: boolean;
  hint: string;
}

export function profileChecklist(profile: CreatorProfile): ChecklistItem[] {
  const hasRate = profile.services.some(
    (s) => s.visible !== false && (s.rateVisibility === "on_request" || (s.startingPrice ?? 0) > 0),
  );
  return [
    {
      id: "photo",
      label: "Add a profile photo",
      done: Boolean(profile.photoUrl),
      hint: "Brands look for a face before they read the rates.",
    },
    {
      id: "intro",
      label: "Write a short intro",
      done: Boolean((profile.intro || profile.bio || "").trim()),
      hint: "One or two sentences on what you make.",
    },
    {
      id: "work",
      label: "Add at least three pieces of work",
      done: profile.photos.filter((p) => p.visible !== false).length + profile.videos.filter((v) => v.visible !== false).length >= 3,
      hint: "Photos or UGC videos. Recent public posts can be accepted as suggestions.",
    },
    {
      id: "rate",
      label: "Add a rate or mark rates on request",
      done: hasRate,
      hint: "A starting price, or rates on request.",
    },
    {
      id: "turnaround",
      label: "Add turnaround",
      done: Boolean(profile.turnaround || profile.services.some((s) => s.turnaround)),
      hint: "How long a brand should expect to wait.",
    },
    {
      id: "email",
      label: "Add a contact email",
      done: Boolean(profile.contactEmail),
      hint: "Used for briefs. You choose whether it shows on the page.",
    },
    {
      id: "stats",
      label: "Add at least one labelled stat",
      done: profile.metrics.some((m) => m.value && m.asOf),
      hint: "Every number needs a source and a date.",
    },
  ];
}

export function brandReadiness(profile: CreatorProfile): { score: number; items: ChecklistItem[] } {
  const items = profileChecklist(profile);
  const done = items.filter((item) => item.done).length;
  return { score: Math.round((done / items.length) * 100), items };
}
