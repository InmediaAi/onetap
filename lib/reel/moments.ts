import { buildFilmPrompt, type FilmOpts } from "@/lib/film/formats";

/**
 * "Moments" for the /reel consumer landing page — curated one-tap presets over
 * the Creator film formats (lib/film/formats.ts). Each Moment fixes a format id
 * + a small set of options, so the user just picks one and generates.
 *
 * The /reel flow is GARMENT-LESS: the user's own photo is animated straight into
 * the scene (composeReel with no pieceImage → /api/generate-video). So a Moment
 * only needs the VIDEO prompt; the garment description is phrased for a person in
 * their own clothes ("their own outfit").
 */

export interface Moment {
  id: string;
  label: string;
  sub: string;
  emoji: string;
  /** A FILM_FORMATS id (lib/film/formats.ts). */
  formatId: string;
  /** Fixed option selections for that format. */
  opts: FilmOpts;
  /** Nudge the first/hero moment. */
  trending?: boolean;
}

export const MOMENTS: Moment[] = [
  {
    id: "runway",
    label: "Runway Model",
    sub: "Walk a fashion-show catwalk",
    emoji: "💃",
    formatId: "runway",
    opts: {},
    trending: true,
  },
  {
    id: "golden-street",
    label: "Golden Hour Street",
    sub: "Editorial city walk, golden light",
    emoji: "🌇",
    formatId: "streetstyle",
    opts: { time: "Golden hour", loc: "European cobblestone" },
  },
  {
    id: "cinematic",
    label: "Cinematic Campaign",
    sub: "Slow, luxe brand film",
    emoji: "🎬",
    formatId: "cinematic",
    opts: {},
  },
  {
    id: "paris-fw",
    label: "Paris Fashion Week",
    sub: "Front-row arrival energy",
    emoji: "🥂",
    formatId: "fashionweek",
    opts: { city: "Paris" },
  },
  {
    id: "slow-living",
    label: "Slow Living",
    sub: "Dreamy, atmospheric b-roll",
    emoji: "☕",
    formatId: "slowliving",
    opts: {},
  },
  {
    id: "reveal",
    label: "Outfit Reveal",
    sub: "Dramatic, shareable moment",
    emoji: "✨",
    formatId: "reveal",
    opts: {},
  },
];

export function getMoment(id: string | null): Moment | undefined {
  return MOMENTS.find((m) => m.id === id);
}

/** The video (film) prompt for a Moment — the user keeps their own outfit. */
export function momentPrompt(m: Moment): string {
  return buildFilmPrompt(m.formatId, m.opts, "their own outfit");
}
