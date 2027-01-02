import assert from "node:assert/strict";
import {
  confirmEmail,
  confirmUrl,
  mailFrom,
  mailReplyTo,
  rateLimit,
  recoveryEmail,
  sendAuthEmail,
  validEmail,
  issueConfirmEmail,
  issueRecoveryEmail,
  issueSignupEmail,
} from "../lib/auth-mail.ts";

assert.equal(validEmail("mitul+creatortest2@inmediaai.com"), true);
assert.equal(validEmail("not-an-email"), false);

const key = `test:${Date.now()}`;
for (let i = 0; i < 5; i += 1) assert.equal(rateLimit(key, 1_000), true);
assert.equal(rateLimit(key, 1_000), false);
assert.equal(rateLimit(key, 1_000 + 10 * 60 * 1000 + 1), true);

const href = confirmUrl("https://preview.example", "abc123", "signup", "/onboarding");
assert.equal(href, "https://preview.example/auth/confirm?token_hash=abc123&type=signup&next=%2Fonboarding");

const previousFrom = process.env.RESEND_FROM;
delete process.env.RESEND_FROM;
delete process.env.RESEND_FROM_EMAIL;
assert.equal(mailFrom(), "OneTap Atelier <hello@onetapatelier.com>");
assert.equal(mailReplyTo(), "hello@onetapatelier.com");
process.env.RESEND_FROM = "Creator Desk <desk@onetapatelier.com>";
assert.equal(mailFrom(), "Creator Desk <desk@onetapatelier.com>");
assert.equal(mailReplyTo(), "desk@onetapatelier.com");
if (previousFrom === undefined) delete process.env.RESEND_FROM;
else process.env.RESEND_FROM = previousFrom;

const confirm = confirmEmail(href);
assert.equal(confirm.subject, "Confirm your email to finish your creator page");
assert.match(confirm.html, /#141414/);
assert.match(confirm.html, /OneTap Atelier/);
assert.match(confirm.html, /Confirm email/);
assert.match(confirm.html, /Open this link to finish your creator page/);
assert.match(confirm.html, /https:\/\/preview\.example\/auth\/confirm\?token_hash=abc123/);
assert.match(confirm.html, /OneTap Atelier/);
assert.match(confirm.text, /Confirm your email to finish your creator page/);
assert.match(confirm.text, /token_hash=abc123/);
assert.match(confirm.text, /OneTap Atelier/);
assert.equal(confirm.html.includes("<script"), false);
assert.equal(confirm.html.includes("bit.ly"), false);
assert.equal(/list-unsubscribe/i.test(confirm.html), false);

const recoveryHref = confirmUrl("https://preview.example", "rec123", "recovery", "/reset-password");
const recovery = recoveryEmail(recoveryHref);
assert.equal(recovery.subject, "Reset your OneTap Atelier password");
assert.match(recovery.html, /Reset password/);
assert.match(recovery.text, /type=recovery/);

const calls = [];
const admin = {
  auth: {
    admin: {
      async generateLink(input) {
        calls.push(input);
        if (input.email === "missing@example.com") {
          return { data: { properties: null }, error: { message: "User not found" } };
        }
        if (input.email === "taken@example.com" && input.type === "signup") {
          return { data: { properties: null }, error: { message: "User already registered" } };
        }
        return { data: { properties: { hashed_token: `${input.type}-token` } }, error: null };
      },
    },
  },
};

const sent = [];
async function send(to, message, idempotencyKey) {
  sent.push({ to, message, idempotencyKey });
}

const created = await issueSignupEmail({
  admin,
  email: "new@example.com",
  password: "preview-pass-1",
  origin: "https://preview.example",
  pendingImport: "https://www.instagram.com/onetapatelier",
  send,
});
assert.equal(created.ok, true);
assert.equal(calls[0].type, "signup");
assert.equal(calls[0].password, "preview-pass-1");
assert.equal(sent[0].message.subject, "Confirm your email to finish your creator page");
assert.match(sent[0].message.text, /type=signup/);
assert.match(sent[0].message.text, /next=%2Fonboarding/);
assert.equal(sent[0].idempotencyKey, "creator-signup/signup-token");

const taken = await issueSignupEmail({
  admin,
  email: "taken@example.com",
  password: "preview-pass-1",
  origin: "https://preview.example",
  send,
});
assert.deepEqual(taken, { ok: false, reason: "exists" });

await issueConfirmEmail({
  admin,
  email: "new@example.com",
  origin: "https://preview.example",
  send,
});
assert.equal(calls.at(-1).type, "magiclink");
assert.match(sent.at(-1).message.text, /type=magiclink/);

const beforeMissing = sent.length;
await issueRecoveryEmail({
  admin,
  email: "missing@example.com",
  origin: "https://preview.example",
  send,
});
assert.equal(sent.length, beforeMissing);

await issueRecoveryEmail({
  admin,
  email: "new@example.com",
  origin: "https://preview.example",
  send,
});
assert.equal(calls.at(-1).type, "recovery");
assert.match(sent.at(-1).message.text, /type=recovery/);
assert.match(sent.at(-1).message.text, /next=%2Freset-password/);

const previousKey = process.env.RESEND_API_KEY;
const previousFromEmail = process.env.RESEND_FROM_EMAIL;
const previousFetch = globalThis.fetch;
delete process.env.RESEND_FROM;
delete process.env.RESEND_FROM_EMAIL;
process.env.RESEND_API_KEY = "re_test_key";
let posted;
globalThis.fetch = async (url, init) => {
  posted = { url, init };
  return { ok: true, text: async () => "" };
};
await sendAuthEmail("new@example.com", confirm, "creator-signup/signup-token");
assert.equal(posted.url, "https://api.resend.com/emails");
assert.equal(posted.init.headers.authorization, "Bearer re_test_key");
assert.equal(posted.init.headers["idempotency-key"], "creator-signup/signup-token");
const body = JSON.parse(posted.init.body);
assert.equal(body.from, "OneTap Atelier <hello@onetapatelier.com>");
assert.equal(body.reply_to, "hello@onetapatelier.com");
assert.deepEqual(body.to, ["new@example.com"]);
assert.equal(body.subject, "Confirm your email to finish your creator page");
assert.equal(typeof body.html, "string");
assert.equal(typeof body.text, "string");
assert.equal(body.headers["Auto-Submitted"], "auto-generated");
assert.equal(body.headers["X-Auto-Response-Suppress"], "All");
assert.equal("List-Unsubscribe" in body.headers, false);
assert.equal("List-Unsubscribe-Post" in body.headers, false);
globalThis.fetch = previousFetch;
if (previousKey === undefined) delete process.env.RESEND_API_KEY;
else process.env.RESEND_API_KEY = previousKey;
if (previousFrom === undefined) delete process.env.RESEND_FROM;
else process.env.RESEND_FROM = previousFrom;
if (previousFromEmail === undefined) delete process.env.RESEND_FROM_EMAIL;
else process.env.RESEND_FROM_EMAIL = previousFromEmail;

console.log("PASS auth-resend");
