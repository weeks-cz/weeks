-- Rozepsané přihlášky (krok 1) a evidence e-mailů s odkazem na dokončení.
--
-- Rozepsaná přihláška NENÍ přihláška: žije v samostatné tabulce, nedrží místo,
-- nemá platbu a nikdo ji nepočítá. Tabulka `registrations`, funkce
-- `create_registration()` ani pravidlo kapacity se NEMĚNÍ. Databázi sdílí
-- weeks-hub; ten čte `registrations`, na tyhle dvě tabulky nesahá.
--
--   registration_drafts        jméno, e-mail a telefon rodiče, termín a volba
--                              „jako dárek“. Fakturační adresa se neukládá.
--                              Nejvýš jeden řádek na e-mail. Údaje o dítěti
--                              tu nemají ani sloupec.
--   registration_draft_emails  na kterou adresu (jen otisk) už e-mail odešel.
--                              Řádek přežije smazání rozepsané přihlášky, takže
--                              ani opakované zadání cizí adresy neposílá další
--                              e-maily. Maže se po 30 dnech.
--
--   email_hash                 HMAC-SHA256 adresy (klíč má jen server).
--   *_link_hash / browser_key_hash   SHA-256 tokenu, token sám se neukládá.
--
-- RLS zapnuté bez policy a odebraná práva: přístup jen přes service role.
-- Idempotentní.
--
-- POŘADÍ NASAZENÍ: tahle migrace → web → teprve pak ROZEPSANA_PRIHLASKA=1.

CREATE TABLE IF NOT EXISTS registration_drafts (
  email_hash TEXT PRIMARY KEY CHECK (email_hash ~ '^[0-9a-f]{64}$'),
  parent_name TEXT NOT NULL CHECK (char_length(parent_name) <= 200),
  parent_email TEXT NOT NULL CHECK (char_length(parent_email) <= 254),
  parent_phone TEXT NOT NULL CHECK (char_length(parent_phone) <= 20),
  term_id TEXT NOT NULL CHECK (char_length(term_id) <= 100),
  is_gift BOOLEAN NOT NULL DEFAULT FALSE,
  marketing_consent BOOLEAN NOT NULL DEFAULT FALSE,
  marketing_consent_at TIMESTAMPTZ,
  browser_key_hash TEXT NOT NULL CHECK (browser_key_hash ~ '^[0-9a-f]{64}$'),
  first_link_hash TEXT CHECK (first_link_hash ~ '^[0-9a-f]{64}$'),
  reminder_link_hash TEXT CHECK (reminder_link_hash ~ '^[0-9a-f]{64}$'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  saved_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS registration_draft_emails (
  email_hash TEXT PRIMARY KEY CHECK (email_hash ~ '^[0-9a-f]{64}$'),
  first_sent_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  reminder_sent_at TIMESTAMPTZ
);

ALTER TABLE registration_drafts ENABLE ROW LEVEL SECURITY;
ALTER TABLE registration_draft_emails ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON registration_drafts, registration_draft_emails FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON registration_drafts, registration_draft_emails TO service_role;

COMMENT ON TABLE registration_drafts IS
  'Rozepsané přihlášky weeks.cz (jen krok 1). Nejsou to přihlášky a nedrží místo. Maže se po 30 dnech. Jen service role.';
COMMENT ON TABLE registration_draft_emails IS
  'Otisky adres, na které už odešel e-mail k rozepsané přihlášce (nejvýš jeden a jedno připomenutí). Maže se po 30 dnech. Jen service role.';
