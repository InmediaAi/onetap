import type { CreatorProfile } from "./types";

type Visibility = CreatorProfile["sectionVisibility"] & {
  ratesHidden?: boolean;
  showcaseDone?: boolean;
  unpublishedChanges?: boolean;
};

export function visibilityWithFlags(profile: CreatorProfile): CreatorProfile["sectionVisibility"] {
  return {
    ...profile.sectionVisibility,
    ratesHidden: Boolean(profile.ratesHidden),
    showcaseDone: Boolean(profile.showcaseDone) || profile.status === "published",
    unpublishedChanges: Boolean(profile.hasUnpublishedChanges),
  } as CreatorProfile["sectionVisibility"];
}

export function flagsFromVisibility(raw: unknown, status?: string | null, showcaseDone?: unknown, ratesHidden?: unknown) {
  const visibility = raw && typeof raw === "object" ? (raw as Visibility) : null;
  return {
    ratesHidden: Boolean(ratesHidden || visibility?.ratesHidden),
    showcaseDone: Boolean(showcaseDone || visibility?.showcaseDone || status === "published"),
    hasUnpublishedChanges: Boolean(visibility?.unpublishedChanges),
  };
}

export function withStoredFlags(profile: CreatorProfile): CreatorProfile {
  const showcaseDone = Boolean(profile.showcaseDone) || profile.status === "published";
  return {
    ...profile,
    showcaseDone,
    ratesHidden: Boolean(profile.ratesHidden),
    sectionVisibility: visibilityWithFlags({ ...profile, showcaseDone }),
  };
}
