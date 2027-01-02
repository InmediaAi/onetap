# OneTap Creator Profile

Standalone app note, 2 January 2027: public profiles are served at `/<slug>` because this app is the creator subdomain. The demo paths under `/creator/<slug>` below describe the earlier prototype.

Checked 1 January 2027. This is the product note for the creator-profile app. Prices and the Pro feature list follow `VALUE_CASE.md`.

## Target users

- **Creators.** Women working in fashion, beauty, UGC, and lifestyle. They arrive from Instagram on a phone and need a page a brand can use.
- **Brands.** Viewers, not the signup audience. A brand manager opens the shared link, checks the work and the labelled numbers, and sends a brief.

## Core job

Turn a social link into a brand-ready profile the creator can edit and put in her bio. The page shows how to work with her. It is a booking page, not a fan link list.

Promise on the landing page: “Your Instagram shows your world. OneTap shows brands how to work with you.”

## Journey

1. She lands on `/` and pastes an Instagram, TikTok, YouTube, or X link.
2. The page shows “We found @handle” and a preview of the profile being assembled from public data only.
3. She signs up with email and password to claim the draft. No social password is asked.
4. She finishes the draft in the editor: checklist, Brand Readiness guide, inline edits, uploads, rates, past brands, contact email, and slug.
5. Publish shows the shareable URL, copy, QR code, and a tip to put the link first in her bio.
6. The dashboard shows the public URL, views, enquiry inbox, edit, media kit, and the Pro upsell.
7. A brand opens `/creator/<slug>`, reads only the sections that have content, and sends a brief. The brief lands in her inbox.

```mermaid
flowchart TD
  landing["Landing / paste link"] --> preview["We found @handle"]
  preview --> signup["Sign up to claim"]
  signup --> editor["Finish your profile"]
  editor --> publish["Publish"]
  publish --> success["Share URL, copy, QR"]
  success --> dashboard["Dashboard"]
  dashboard --> publicPage["Public profile"]
  publicPage --> brief["Brand sends a brief"]
  brief --> inbox["Enquiry inbox"]
  login["Log in"] --> dashboard
```

## Screens

| Screen | Path | Who |
| --- | --- | --- |
| Landing | `/` | Creator |
| Login | `/login` | Creator |
| Editor | `/editor` | Owner |
| Dashboard | `/dashboard` | Owner |
| Public profile | `/creator/<slug>` | Brand |
| Media kit | `/creator/<slug>/media-kit` | Brand |
| Giovana demo | `/creator/gigischmitz_` | Example |
| Storm demo | `/creator/stormiam` | Example |
| Giovana studio | `/creator/gigischmitz_/studio` | Pro example |

`/create` redirects to `/`.

## Free and Pro in this flow

Free, and working in this demo:

- Public profile, sourced or self-reported numbers with labels, portfolio, brief form, shareable link, OneTap branding
- Enquiry inbox for briefs sent from a created profile
- Media kit page that uses the same profile fields

Pro, $9/month or $79/year, shown as “Coming with Pro” with illustrative numbers labelled as such:

- Brand pitch links with open and view tracking
- Views by source
- Reply templates
- Synced media-kit PDF as a paid download polish
- Custom domain and no OneTap branding
- Verified stats refresh
- Collaboration history and testimonial requests

No payment is taken in this demo.

## Success metrics

- Link to signup: paste submitted, then account created
- Signup to published: draft claimed, then Publish
- Published to shared: success screen copy or QR use. This demo does not track the copy click yet.
- Views: public profile opens, counted on the dashboard
- Enquiries: briefs stored from the public form

## Demo-only vs production

Demo-only:

- No outbound email, and no email verification
- No payments
- Pro studio numbers on the Giovana studio page stay illustrative
- Brand Readiness is a checklist guide, not a guarantee
- The published app is private, so a share URL opens only for a signed-in viewer with access
- Local preview stores data in PGlite. The published app uses Postgres.

Production later:

- Email verification and password reset, once outbound email is approved
- Shared login with onetapatelier.com
- Official API keys for YouTube and X
- Instagram Graph API Business Discovery, once the Meta app and tokens are set
- Instagram Login for verified audience insights
- Real Pro billing and pitch tracking

## Public data rules

Fetch only through legitimate routes:

- Official APIs when `YOUTUBE_API_KEY` or `X_BEARER_TOKEN` is set
- TikTok oEmbed and X oEmbed, which are public embed endpoints
- YouTube public RSS when the link contains a channel id or a `/user/` name

Do not scrape behind a login. Instagram oEmbed currently redirects to a login page, so it is not used. A YouTube `@handle` is not resolved through the legacy `user=` feed, because that feed can return a different channel. Every fetched field shows its source and date. Anything not fetched stays an empty prompt, such as “Add your follower count — shown as self-reported.”

When `IG_GRAPH_ACCESS_TOKEN` and `IG_BUSINESS_ACCOUNT_ID` are set, a pasted Instagram link is read on the server with Business Discovery:

`GET /{ig-user-id}?fields=business_discovery.username(<handle>){username,name,biography,profile_picture_url,followers_count,follows_count,media_count,website,media.limit(12){caption,media_type,media_url,thumbnail_url,permalink,timestamp,like_count,comments_count}}`

The draft can then prefill name, bio, avatar, followers, and an average engagement rate computed from the returned posts: `(likes + comments) / followers`, averaged across posts that include both counts. Recent posts are suggestions in the portfolio row. The creator accepts or skips each one. Each of those fields is labelled `Public via Instagram Graph API, <date>`. The access token stays on the server and is never sent to the browser.

Business Discovery only returns Instagram Business or Creator accounts. A personal account, a missing handle, or an age-gated account falls back to the handle and manual fields. If the env vars are not set, the same manual fallback is used. If the long-lived token expires or is rejected, the lookup also falls back to manual entry and does not invent figures. The server calls Graph API `v27.0`.

## Instagram Graph API setup

Business Discovery uses the Instagram API with Facebook Login. It is separate from the Connect Instagram button.

1. Create a Meta app at [developers.facebook.com](https://developers.facebook.com/). Add the Instagram product and set up Instagram API with Facebook Login.
2. Use an Instagram Business or Creator account that OneTap controls, linked to a Facebook Page. That account is the one making the query. Its Instagram user id is `IG_BUSINESS_ACCOUNT_ID`.
3. Generate a User access token with `instagram_basic`, `instagram_manage_insights`, and `pages_read_engagement`. If the Page role was granted through Business Manager, also grant `ads_read` or `ads_management`. A long-lived token lasts about 60 days and must be replaced before it expires.
4. Store the token as `IG_GRAPH_ACCESS_TOKEN` and the querying account id as `IG_BUSINESS_ACCOUNT_ID` in App Secrets. Do not put either value in client code. The current querying account id is `17841436803015356`.
5. While the app is in development, Standard Access can read accounts used by people who have a role on the app. Looking up other creators' Business or Creator accounts needs Advanced Access.
6. Submit App Review for those permissions. Each permission needs a use-case description and a screencast. The use case here is: the creator pastes her own public Instagram link, and the server reads name, bio, avatar, follower count, and recent public posts to prefill a draft she can edit. Business Verification is required for Advanced Access.
7. After the secrets are set, paste an Instagram Business or Creator link. A personal account should show the fallback note and leave the fields for the creator to type.

## Connect Instagram

`Connect Instagram` is a stub for Instagram API with Instagram Login. That login can later return verified audience insights for the creator's own professional account, and it does not require a Facebook Page. The button stays disabled with “Coming soon” until `IG_LOGIN_APP_ID` and `IG_LOGIN_APP_SECRET` exist. Even after those credentials exist, this demo does not start the login flow yet, and it never asks for an Instagram password. Tokens from that login must stay on the server.

To prepare that later flow:

1. In the same Meta app, set up Instagram API with Instagram Login.
2. Request `instagram_business_basic` and the insights access Meta lists for media and account insights.
3. Add the app's OAuth redirect URL, and keep the app secret on the server.
4. Complete App Review before creators who do not have a role on the app can connect.

## Auth swap plan

The app talks to auth only through `lib/auth.js`:

- `signUp(email, password)`
- `signIn(email, password)`
- `signOut(request)`
- `getSessionUser(request)`

Today those functions hash the password with bcrypt and store an opaque session token hash in Postgres. The browser gets an http-only cookie.

To swap in onetapatelier.com Supabase auth:

1. Keep the same four functions.
2. Replace the local password check with Supabase email, Google, and Apple sign-in.
3. Map the Supabase user id onto `users.external_id`. The column is already there.
4. Keep profile ownership on the local user row, so editor and dashboard checks do not change.
5. Stop issuing the local password cookie once Supabase sessions are the source of truth.
6. Add email verification at that point. It is a known gap in this demo because outbound email is not approved.

## Known gaps

- No email verification or password reset
- Instagram Graph API keys are not set yet, so Instagram paste currently keeps the handle and asks for the rest by hand
- Connect Instagram stays Coming soon until Instagram Login credentials exist, and the login flow itself is not live in this demo
- TikTok official API keys are not used; TikTok oEmbed can fill a display name
- YouTube `@handle` needs `YOUTUBE_API_KEY` before channel details can be filled
- X oEmbed confirms the profile exists and does not return follower counts
- Share links on the private app are not public to the open internet
- Pro features are labelled previews, not live tracking
