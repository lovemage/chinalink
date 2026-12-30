-- Admin edits to the partner brands on /supply-chain. Additive and safe to re-run.
ALTER TABLE site_settings ADD COLUMN IF NOT EXISTS partner_cases jsonb;
