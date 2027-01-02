-- Additive only. Do not apply from the agent. Mitul applies this after review.
-- rates_hidden lets a creator hide every price while the deliverables stay visible.
-- format is the deliverable format, separate from the description.

alter table creator_profile.profiles
  add column if not exists rates_hidden boolean not null default false;

alter table creator_profile.services
  add column if not exists format text;

-- The public view must be replaced after these columns exist so published pages
-- can read rates_hidden and services.format. Until then the app stores
-- ratesHidden inside section_visibility, which the current public view already returns.
