-- Migration: UTM fields on Lead + Campaign model
-- Generated: 2026-04-11

-- ── Add UTM attribution fields to Lead ───────────────────────────────────────
ALTER TABLE "Lead"
  ADD COLUMN IF NOT EXISTS "utmSource"   TEXT,
  ADD COLUMN IF NOT EXISTS "utmMedium"   TEXT,
  ADD COLUMN IF NOT EXISTS "utmCampaign" TEXT,
  ADD COLUMN IF NOT EXISTS "utmTerm"     TEXT,
  ADD COLUMN IF NOT EXISTS "utmContent"  TEXT,
  ADD COLUMN IF NOT EXISTS "fbclid"      TEXT,
  ADD COLUMN IF NOT EXISTS "gclid"       TEXT,
  ADD COLUMN IF NOT EXISTS "landingPage" TEXT;

-- Index for campaign attribution queries
CREATE INDEX IF NOT EXISTS "Lead_companyId_utmCampaign_idx" ON "Lead"("companyId", "utmCampaign");

-- ── Create Campaign model ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS "Campaign" (
  "id"           TEXT         NOT NULL,
  "companyId"    TEXT         NOT NULL,
  "name"         TEXT         NOT NULL,
  "utmCampaign"  TEXT         NOT NULL,
  "totalSpend"   DECIMAL(15,2) NOT NULL DEFAULT 0,
  "startDate"    TIMESTAMP(3),
  "endDate"      TIMESTAMP(3),
  "active"       BOOLEAN      NOT NULL DEFAULT true,
  "createdAt"    TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"    TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "Campaign_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "Campaign_companyId_utmCampaign_key"
  ON "Campaign"("companyId", "utmCampaign");

CREATE INDEX IF NOT EXISTS "Campaign_companyId_idx"
  ON "Campaign"("companyId");

-- FK to Company
ALTER TABLE "Campaign"
  ADD CONSTRAINT IF NOT EXISTS "Campaign_companyId_fkey"
  FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;
