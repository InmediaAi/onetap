import { chromium } from "/tmp/node_modules/playwright/index.mjs";
import { mkdir } from "fs/promises";

const base = process.env.CREATOR_E2E_BASE || "http://127.0.0.1:3001";
const out = process.env.CREATOR_E2E_SHOTS || "/tmp/creator-e2e";
await mkdir(out, { recursive: true });

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

const browser = await chromium.launch({ executablePath: "/usr/local/bin/google-chrome" });
const owner = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const email = `lena.e2e.${Date.now()}@example.com`;

async function shot(page, name) {
  await page.addStyleTag({ content: "nextjs-portal{display:none!important}" }).catch(() => {});
  await page.screenshot({ path: `${out}/${name}.png`, fullPage: false });
}

await owner.goto(`${base}/`, { waitUntil: "networkidle" });
await shot(owner, "01_landing");
await owner.locator(".paste-hero").first().fill("https://www.instagram.com/e2e.lena");
await owner.getByRole("button", { name: "Build my page" }).first().click();
await owner.getByText("We found").waitFor({ timeout: 20000 });
await owner.locator(".preview-anchor").scrollIntoViewIfNeeded();
await shot(owner, "02_lookup");
const lookupText = await owner.locator(".preview-anchor").innerText();
assert(lookupText.includes("Lena Vale"), "Lookup should show the pasted account");
assert(!lookupText.includes("Mira Solenne"), "Lookup must not show the demo creator");
const lookupSrcs = await owner.locator(".preview-anchor img").evaluateAll((nodes) => nodes.map((node) => node.getAttribute("src") || ""));
assert(lookupSrcs.length > 0 && lookupSrcs.every((src) => src.includes("/e2e/")), "Lookup media must come from the pasted account");

await owner.getByRole("button", { name: "Sign up and finish the profile" }).click();
await owner.locator("#auth-email").fill(email);
await owner.locator("#auth-password").fill("preview-pass-1");
await shot(owner, "03_signup");
await owner.getByRole("button", { name: "Create account" }).click();
await owner.waitForURL("**/onboarding", { timeout: 20000 });
await owner.getByRole("heading", { name: "Profile" }).waitFor();
await shot(owner, "04_onboarding_profile");
const niche = await owner.getByLabel("Niche").inputValue();
const bio = await owner.getByLabel("Bio").inputValue();
assert(/fashion/i.test(niche) || /fashion/i.test(bio), "Niche or bio should be drafted from the public bio");
assert(!bio.includes("18.2k"), "Onboarding must not invent demo stats");

await owner.getByRole("button", { name: "Continue" }).click();
await owner.getByRole("heading", { name: "Showcase" }).waitFor();
await owner.waitForTimeout(300);
const showcaseSrcs = await owner.locator(".media-tile img").evaluateAll((nodes) => nodes.map((node) => node.getAttribute("src") || ""));
assert(showcaseSrcs.length > 0, "Showcase should list this account's public media");
assert(showcaseSrcs.every((src) => src.includes("/e2e/")), "Showcase media must come from the pasted account");
assert(!showcaseSrcs.some((src) => src.includes("/demo/")), "Showcase must not include demo media");
const showcaseCopy = await owner.locator("body").innerText();
assert(showcaseCopy.includes("Reels 6 selected of 7"), "The best 6 reels should be preselected and every reel should be listed");
assert(showcaseCopy.includes("Photos 8 selected of 9"), "Text-heavy stills should stay unselected and every photo should be listed");
await shot(owner, "05_onboarding_showcase");

await owner.getByRole("button", { name: "Continue" }).click();
await owner.getByRole("heading", { name: "Links" }).waitFor();
const instagramValue = await owner.getByLabel("URL").first().inputValue();
assert(instagramValue.includes("instagram.com/e2e.lena"), "Onboarding should keep the pasted Instagram link");
await owner.getByRole("button", { name: "Add link" }).click();
const tiktok = owner.getByLabel("URL").nth(1);
await tiktok.click();
await tiktok.pressSequentially("https://www.tiktok.com/@e2e.lena", { delay: 15 });
assert((await tiktok.inputValue()) === "https://www.tiktok.com/@e2e.lena", "Link typing must keep the full URL");
await tiktok.blur();
assert((await owner.getByLabel("Platform").nth(1).inputValue()) === "tiktok", "A TikTok URL should stay detected as TikTok");
await shot(owner, "06_onboarding_links");
await owner.getByRole("button", { name: "Continue" }).click();
await owner.getByRole("heading", { name: "Deliverables" }).waitFor();
await shot(owner, "07_onboarding_deliverables");
await owner.getByRole("button", { name: "Save and edit page" }).click();
await owner.waitForURL("**edit=1**", { timeout: 20000 });
await owner.locator(".cp-hero-photo img").waitFor({ timeout: 10000 });
await shot(owner, "08_edit_mode");
const editText = await owner.locator("body").innerText();
assert(await owner.getByRole("button", { name: "Menu" }).count() > 0, "Owner header should show Menu on mobile");
assert(editText.includes("Edit") || editText.includes("Preview"), "Owner edit mode should be obvious");
assert(!editText.includes("Audience"), "Audience section should be gone");
assert(!/\bStats\b/.test(editText), "Stats section should be gone");

await owner.getByRole("button", { name: "Edit profile" }).click();
await owner.getByLabel("Niche").fill("Fashion films");
await owner.getByRole("button", { name: "Close" }).click();
await owner.getByRole("button", { name: "Edit rates" }).click();
await owner.getByLabel("Hide all rates").check();
await owner.getByLabel("Title").first().fill("Studio film");
await shot(owner, "09_edit_deliverables");
await owner.getByRole("button", { name: "Close" }).click();
await owner.waitForTimeout(900);
await owner.reload({ waitUntil: "networkidle" });
await owner.getByRole("button", { name: "Edit rates" }).click();
assert(await owner.getByLabel("Hide all rates").isChecked(), "Hide all rates should survive a reload");
await owner.getByRole("button", { name: "Close" }).click();
await owner.getByRole("button", { name: "Publish" }).click();
await owner.getByText("Your page is live").waitFor({ timeout: 15000 });
await shot(owner, "10_published");

const slugPath = new URL(owner.url()).pathname;
if (await owner.getByRole("heading", { name: "Share" }).count() === 0) {
  await owner.getByRole("button", { name: "Share" }).first().click();
}
await owner.getByRole("heading", { name: "Share" }).waitFor();
const shareText = await owner.locator("body").innerText();
assert(shareText.includes(`${new URL(owner.url()).origin}${slugPath}`), "Share URL should use the current site origin");
assert(!shareText.includes("localhost:3001") || new URL(owner.url()).origin.includes("localhost:3001"), "Share URL must not fall back to localhost on a deployed host");
await shot(owner, "11_share");
await owner.getByRole("button", { name: "Close" }).click();

const visitorContext = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const visitor = await visitorContext.newPage();
await visitor.goto(`${base}${slugPath}`, { waitUntil: "networkidle" });
await visitor.reload({ waitUntil: "networkidle" });
const cached = await visitor.locator(".cp-hero-photo img, #lookbook img").first().evaluate((img) => {
  const style = getComputedStyle(img);
  return { complete: img.complete, width: img.naturalWidth, opacity: style.opacity };
});
assert(cached.complete && cached.width > 0 && cached.opacity === "1", "A cached image should become visible after reload");
const visitorText = await visitor.locator("body").innerText();
assert(!visitorText.includes("My page"), "A visitor must not see owner controls");
assert(await visitor.getByRole("button", { name: "Edit", exact: true }).count() === 0, "A visitor must not see Edit");
assert(await visitor.getByRole("link", { name: "Edit", exact: true }).count() === 0, "A visitor must not see an Edit link");
assert(visitorText.includes("Rates on request"), "Hidden rates should read as on request");
assert(!/\$\d/.test(visitorText), "A visitor must not see prices when rates are hidden");
assert(!visitorText.includes("Audience"), "Visitor page should not show Audience");
const publicSrcs = await visitor.locator("img, video").evaluateAll((nodes) => nodes.map((node) => node.getAttribute("src") || node.getAttribute("poster") || ""));
assert(!publicSrcs.some((src) => src.includes("/demo/gigi") || src.includes("/demo/storm")), "Public page must not show another creator's media");
await shot(visitor, "12_visitor");

await visitor.locator("#enquire").scrollIntoViewIfNeeded();
await visitor.getByLabel("Brand name").fill("Atelier House");
await visitor.getByLabel("Work email").fill("hello@atelier.example");
await visitor.getByLabel("Message").fill("Editorial stills for a spring fragrance launch.");
await visitor.getByRole("button", { name: "Send enquiry" }).click();
await visitor.getByText("Thank you. Your brief has been sent").waitFor({ timeout: 15000 });
await shot(visitor, "13_enquiry");

await owner.goto(`${base}/dashboard`, { waitUntil: "networkidle" });
await owner.getByText("Atelier House").waitFor({ timeout: 15000 });
owner.once("dialog", (dialog) => dialog.accept());
await owner.getByRole("button", { name: "Unpublish" }).click();
await owner.getByText("Draft").waitFor({ timeout: 10000 });
await visitor.goto(`${base}${slugPath}`, { waitUntil: "networkidle" });
assert((await visitor.locator("body").innerText()).includes("This page is private"), "An unpublished page should be private to visitors");
await owner.getByRole("button", { name: "Publish" }).click();
await owner.getByText("Published").waitFor({ timeout: 10000 });
assert((await owner.locator("body").innerText()).includes("1 enquiry"), "Dashboard should say 1 enquiry");
assert(await owner.getByRole("button", { name: "Menu" }).count() > 0, "Signed-in header should show Menu on mobile");
await shot(owner, "14_dashboard");

await owner.goto(`${base}/`, { waitUntil: "networkidle" });
await owner.getByRole("link", { name: "Edit my page" }).waitFor({ timeout: 10000 });
await owner.getByRole("button", { name: "Menu" }).waitFor();
await owner.getByRole("button", { name: "Menu" }).click();
await owner.getByRole("link", { name: "My page", exact: true }).waitFor();
await owner.getByRole("button", { name: "Log out" }).waitFor();
await owner.getByRole("button", { name: "Close" }).click();
await shot(owner, "15_landing_signed_in");

await visitor.goto(`${base}/mira-solenne`, { waitUntil: "networkidle" });
const demoSrcs = await visitor.locator("#reels img, #reels video").evaluateAll((nodes) => nodes.map((node) => node.getAttribute("src") || node.getAttribute("poster") || ""));
assert(demoSrcs.length > 0, "Demo page should still show reels");
assert(demoSrcs.every((src) => src.includes("/demo/gigi/")), "Demo reels must stay on Mira's own stills");
assert(await visitor.getByRole("button", { name: "Edit", exact: true }).count() === 0, "Demo page must not show Edit to a visitor");
assert(await visitor.getByRole("link", { name: "Edit", exact: true }).count() === 0, "Demo page must not show an Edit link to a visitor");
await shot(visitor, "16_demo");

await visitor.goto(`${base}${slugPath}/media-kit`, { waitUntil: "networkidle" });
const kit = await visitor.locator("body").innerText();
assert(!kit.includes("Numbers"), "Media kit should not show stats");
assert(kit.includes("Studio film") || kit.includes("Deliverables"), "Media kit should show deliverables");
await shot(visitor, "17_media_kit");

console.log("PASS", slugPath);
await browser.close();
