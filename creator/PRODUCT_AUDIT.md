# Creator product audit

Checked 2 January 2027 against the live flow, the Mira reference page, and common mobile product guidance: Apple Human Interface Guidelines (44pt targets, thumb reach), Material 3 navigation, Nielsen Norman onboarding and form UX, WCAG 2.2 AA, and Core Web Vitals. Premium creator pages such as Linktree, Beacons, Stan, Passionfroot, and Collabstr were used only as product benchmarks: one URL, a clear edit path, and a booking action. No competitor UI was copied.

## Issues and fixes

| Issue | Guideline | Fix |
| --- | --- | --- |
| Sign up and log in sent people to a full page, and OAuth/email links could fall back to `https://www.onetapatelier.com` when the preview host was not allowlisted. | Nielsen Norman: keep people in the task. Auth should not dump the user onto another product. | Sign up and log in open an in-page sheet, a bottom sheet on mobile. Every Supabase `emailRedirectTo` and `redirectTo` is built from the current origin and `/auth/callback` on this app. |
| Email confirmation had only a one-line error. | Nielsen Norman: confirmation states need a next step. | The sheet has a Check your email state, resend, and a return path into onboarding. |
| Logged-in creators still saw a claim form. | Nielsen Norman: do not ask for work already done. | Landing and dashboard detect the session and continue the existing page. |
| Mitul could not find Edit profile. The control appeared only as a small “Edit page” button, and only for the owner. | Apple HIG: primary actions stay visible. Mobile primary actions belong in thumb reach. | Owners always see Edit profile. Mobile gets a sticky dock: Edit, Home, Share, Publish. Dashboard leads with Edit profile. |
| Dashboard sent signed-out users to `/login` and missing profiles to `/editor`. | Flow continuity. | Signed-out dashboard opens the auth sheet. Missing profiles go to onboarding. |
| Landing signup was an inline form under the preview, easy to miss on a phone. | Mobile first, 375–430px. | Claim uses the same sheet. Primary buttons are at least 48px tall. |
| Profile owner tools were easy to miss, and section hide controls showed even when not editing. | Progressive disclosure. | Hide/show controls appear only while editing. Carousel items can move up, down, or be removed. |
| Demo Mira cards on the landing page were not openable. | The example should be inspectable. | `/mira-solenne` is linked from the examples rail and stays labelled illustrative. |
| A second creator pasting the same handle hit “profile address already taken” and could not finish signup. | Error recovery. | Claim now assigns the next free address, such as `mira-solenne-2`. |
| Auth and dashboard had no loading or empty states worth using. | WCAG 2.2 and perceived performance. | Dashboard shows skeleton bars, an empty inbox line, and the auth sheet instead of a hard redirect. |

## Redirect URLs to add in Supabase

Authentication → URL Configuration. Keep Site URL as the creator production host once that domain is live. Add these Redirect URLs:

- `https://creator.onetapatelier.com/**`
- `https://onetap-creator-*-inmedia-s-projects.vercel.app/**`
- `http://localhost:3001/**`
- `http://127.0.0.1:3001/**`

If a preview host is missing, Supabase ignores `emailRedirectTo` / `redirectTo` and sends the browser to the project Site URL. That is the likely reason a preview login landed on onetapatelier.com.

## Still needs owner approval

- Do not merge this PR until Mitul says so.
- Do not apply `supabase/migrations/20270102092600_creator_profile_v2.sql` until Mitul says so.
- Google and Apple still leave the sheet for the provider. They must return to this app’s `/auth/callback`.
