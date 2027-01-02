import assert from "node:assert/strict";
import { flagsFromVisibility, withStoredFlags } from "../lib/profile-flags.ts";
import { fallbackOrigin, originFromHost } from "../lib/origin.ts";

const hidden = flagsFromVisibility({ ratesHidden: true, showcaseDone: true, services: true }, "draft", undefined, undefined);
assert.equal(hidden.ratesHidden, true);
assert.equal(hidden.showcaseDone, true);

const published = flagsFromVisibility({ services: true }, "published", undefined, undefined);
assert.equal(published.showcaseDone, true);
assert.equal(published.ratesHidden, false);

const stored = withStoredFlags({
  ratesHidden: true,
  showcaseDone: false,
  status: "draft",
  sectionVisibility: { services: true },
});
assert.equal(stored.sectionVisibility.ratesHidden, true);

assert.equal(originFromHost("onetap-creator-git-preview.vercel.app", "https"), "https://onetap-creator-git-preview.vercel.app");
assert.equal(originFromHost("localhost:3001", "http"), "http://localhost:3001");

const previous = process.env.NEXT_PUBLIC_SITE_URL;
const vercel = process.env.VERCEL;
const branch = process.env.VERCEL_BRANCH_URL;
process.env.NEXT_PUBLIC_SITE_URL = "http://localhost:3001";
process.env.VERCEL = "1";
process.env.VERCEL_BRANCH_URL = "onetap-creator-git-cursor-creator-profile-v2-inmedia-s-projects.vercel.app";
assert.equal(fallbackOrigin(), "https://onetap-creator-git-cursor-creator-profile-v2-inmedia-s-projects.vercel.app");
process.env.NEXT_PUBLIC_SITE_URL = previous;
process.env.VERCEL = vercel;
process.env.VERCEL_BRANCH_URL = branch;

console.log("PASS flags");
