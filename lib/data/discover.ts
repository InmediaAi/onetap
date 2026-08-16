import "server-only";
import { createReadClient } from "@/lib/supabase/server";
import { rowToProduct, type ProductRow } from "@/lib/supabase/util";
import { products as mockProducts, type Product } from "@/lib/data/products";
import { OCCASIONS, PRODUCT_CATEGORIES, PRODUCT_STYLES, COLOUR_NAMES } from "@/lib/data/vocab";

/**
 * Free-text discovery search for the /discover landing page. Deliberately broad
 * and forgiving — whatever the user types, they should ALWAYS see curated pieces.
 *
 * Strategy: match the query against product name/brand/category text AND against
 * the fixed vocabularies (occasions / categories / styles / colours) via a small
 * synonym map, then OR everything together. If nothing matches (or the query is
 * blank), fall back to the top pieces by editorial rank — the grid is never empty.
 */

const DEFAULT_LIMIT = 24;

/** Casual words → catalog vocab. Lets "office", "party", "beach" find pieces. */
const SYNONYMS: Record<string, string[]> = {
  // occasions
  office: ["Work"], business: ["Work"], meeting: ["Work"], workwear: ["Work"],
  party: ["Party Wear", "Cocktail"], "night out": ["Party Wear", "Cocktail"], club: ["Party Wear"],
  wedding: ["Wedding Guest"], bride: ["Wedding Guest"], guest: ["Wedding Guest"],
  date: ["Date Night"], dinner: ["Date Night"], romantic: ["Date Night"],
  gala: ["Gala Dinner", "Black Tie"], formal: ["Gala Dinner", "Black Tie"], "red carpet": ["Black Tie"], tuxedo: ["Black Tie"],
  beach: ["Vacation", "Resort"], holiday: ["Vacation"], summer: ["Vacation", "Resort"], vacay: ["Vacation"], honeymoon: ["Resort"],
  casual: ["Everyday"], daily: ["Everyday"], errand: ["Everyday"],
  brunch: ["Weekend"], weekend: ["Weekend"],
  // categories
  dress: ["Dresses"], gown: ["Dresses"],
  blazer: ["Blazers", "Tailoring"], suit: ["Blazers", "Tailoring"], jacket: ["Outerwear", "Blazers"],
  jeans: ["Denim"],
  coat: ["Outerwear"], outerwear: ["Outerwear"],
  sweater: ["Knitwear"], knit: ["Knitwear"], jumper: ["Knitwear"], cardigan: ["Knitwear"],
  top: ["Tops & Blouses"], blouse: ["Tops & Blouses"], shirt: ["Shirts"],
  trousers: ["Trousers"], pants: ["Trousers"], slacks: ["Trousers"],
  skirt: ["Skirts"],
  shorts: ["Shorts"],
  jumpsuit: ["Jumpsuits"], romper: ["Jumpsuits"],
  "co-ord": ["Co-Ord Sets"], coord: ["Co-Ord Sets"], set: ["Co-Ord Sets"], matching: ["Co-Ord Sets"],
};

interface Matched {
  occasions: string[];
  categories: string[];
  styles: string[];
  colours: string[];
}

/** Find the vocab terms a free-text query refers to (direct + via synonyms). */
function matchVocab(q: string): Matched {
  const s = q.toLowerCase();
  const inQuery = (term: string) => s.includes(term.toLowerCase());

  const occasions = new Set<string>();
  const categories = new Set<string>();
  const styles = new Set<string>();
  const colours = new Set<string>();

  OCCASIONS.forEach((o) => inQuery(o) && occasions.add(o));
  PRODUCT_CATEGORIES.forEach((c) => inQuery(c) && categories.add(c));
  PRODUCT_STYLES.forEach((st) => inQuery(st) && styles.add(st));
  COLOUR_NAMES.forEach((c) => inQuery(c) && colours.add(c));

  // Synonyms → route each alias hit to the right bucket.
  for (const [alias, targets] of Object.entries(SYNONYMS)) {
    if (!inQuery(alias)) continue;
    for (const t of targets) {
      if ((OCCASIONS as readonly string[]).includes(t)) occasions.add(t);
      else if ((PRODUCT_CATEGORIES as readonly string[]).includes(t)) categories.add(t);
      else if ((PRODUCT_STYLES as readonly string[]).includes(t)) styles.add(t);
      else if ((COLOUR_NAMES as readonly string[]).includes(t)) colours.add(t);
    }
  }

  return {
    occasions: [...occasions],
    categories: [...categories],
    styles: [...styles],
    colours: [...colours],
  };
}

export interface DiscoverResult {
  products: Product[];
  fellBack: boolean;
}

/** Top pieces by editorial rank — the "always something" fallback. */
function topPieces(pool: Product[], limit: number): Product[] {
  return [...pool]
    .filter((p) => !p.campaignOnly)
    .sort((a, b) => (b.oneTapScore ?? 0) - (a.oneTapScore ?? 0))
    .slice(0, limit);
}

/** Score a mock product against the query for the no-Supabase fallback. */
function scoreMock(p: Product, q: string, m: Matched): number {
  const s = q.toLowerCase();
  let score = 0;
  if (p.name.toLowerCase().includes(s)) score += 3;
  if (p.brand.toLowerCase().includes(s)) score += 3;
  if (p.category && p.category.toLowerCase().includes(s)) score += 2;
  if (m.categories.length && p.category && m.categories.includes(p.category)) score += 2;
  if (m.occasions.length && p.occasions?.some((o) => m.occasions.includes(o))) score += 2;
  if (m.styles.length && p.style?.some((st) => m.styles.includes(st))) score += 1;
  if (m.colours.length && p.colours?.some((c) => m.colours.includes(c))) score += 1;
  if (p.description?.toLowerCase().includes(s)) score += 1;
  if (p.stylistNote?.toLowerCase().includes(s)) score += 1;
  return score;
}

export async function discoverProducts(
  q: string,
  limit = DEFAULT_LIMIT,
): Promise<DiscoverResult> {
  const query = q.trim();
  const db = createReadClient();

  // ── Mock fallback (no Supabase) ──
  if (!db) {
    if (!query) return { products: topPieces(mockProducts, limit), fellBack: true };
    const m = matchVocab(query);
    const ranked = mockProducts
      .filter((p) => !p.campaignOnly)
      .map((p) => ({ p, s: scoreMock(p, query, m) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s || (b.p.oneTapScore ?? 0) - (a.p.oneTapScore ?? 0))
      .slice(0, limit)
      .map((x) => x.p);
    if (ranked.length) return { products: ranked, fellBack: false };
    return { products: topPieces(mockProducts, limit), fellBack: true };
  }

  // ── Supabase: broad OR match over text + matched vocab ──
  const base = () =>
    db.from("products").select("*").or("campaign_only.is.null,campaign_only.eq.false");

  const fallback = async (): Promise<DiscoverResult> => {
    try {
      const { data } = await base()
        .order("one_tap_score", { ascending: false, nullsFirst: false })
        .limit(limit);
      return { products: (data as ProductRow[] | null)?.map(rowToProduct) ?? [], fellBack: true };
    } catch {
      return { products: topPieces(mockProducts, limit), fellBack: true };
    }
  };

  if (!query) return fallback();

  const m = matchVocab(query);
  const esc = query.replace(/[%,()]/g, " ").trim();
  const orClauses = [
    `name.ilike.%${esc}%`,
    `brand.ilike.%${esc}%`,
    `category.ilike.%${esc}%`,
  ];
  // Array-column vocab matches (overlap = contains-any). Values may contain
  // spaces ("Wedding Guest", "Quiet Luxury") so each element is quoted.
  const arr = (vals: string[]) => `{${vals.map((v) => `"${v}"`).join(",")}}`;
  if (m.occasions.length) orClauses.push(`occasions.ov.${arr(m.occasions)}`);
  if (m.styles.length) orClauses.push(`style.ov.${arr(m.styles)}`);
  if (m.colours.length) orClauses.push(`colours.ov.${arr(m.colours)}`);
  if (m.categories.length) orClauses.push(`category.in.(${m.categories.map((c) => `"${c}"`).join(",")})`);

  try {
    const { data, error } = await base()
      .or(orClauses.join(","))
      .order("one_tap_score", { ascending: false, nullsFirst: false })
      .limit(limit);
    if (error) throw error;
    const products = (data as ProductRow[]).map(rowToProduct);
    if (products.length) return { products, fellBack: false };
    return fallback();
  } catch {
    return fallback();
  }
}
