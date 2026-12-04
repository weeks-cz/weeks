-- Dárkové poukazy (Vánoce 2026).
--
-- Poukaz = zaplacená přihláška na konkrétní turnus, ne poukaz na částku.
-- Dárek je přihláška, ke které existuje řádek v gift_vouchers (1 : 1).
-- Tabulka `registrations` ani funkce `create_registration()` (sdílené s hubem)
-- se NEMĚNÍ: řádek vkládá web hned po create_registration v /api/register.
--
--   token          tajemství v odkazu /poukaz/<token> (32 B base64url). Pouští
--                  jen k poukazu (grafika, jméno, věnování, PDF), ne k údajům
--                  rodiče/dítěte. Zneplatnění = přepsat token.
--   cislo          číslo objednávky pro lidi („W-7K3M9Q“) — na poukazu,
--                  v e-mailech, na stránce potvrzení; s e-mailem z objednávky
--                  slouží k „ztratil jsem e-mail“ (poukaz jde jen na ten e-mail).
--   design         grafika PDF (src/lib/poukaz/typy.ts).
--   recipient_name / dedication   nepovinné; prázdné = linky k vepsání rukou.
--   resent_at      cooldown opakovaného odeslání.
--
-- RLS zapnuté bez policy: přístup jen přes service role (stejně jako
-- registration_payments). Idempotentní.
--
-- POŘADÍ NASAZENÍ: tahle migrace → teprve pak web. Bez ní dárková přihláška
-- selže (registrace se stornuje a rodič dostane chybu), běžná funguje dál.

CREATE TABLE IF NOT EXISTS gift_vouchers (
  registration_id UUID PRIMARY KEY REFERENCES registrations(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE CHECK (char_length(token) = 43),
  cislo TEXT NOT NULL UNIQUE CHECK (cislo ~ '^W-[2-9A-HJKMNP-Z]{6}$'),
  design TEXT NOT NULL DEFAULT 'klasik' CHECK (design IN ('klasik', 'skladaci', 'hravy')),
  recipient_name TEXT CHECK (recipient_name IS NULL OR char_length(recipient_name) <= 60),
  dedication TEXT CHECK (dedication IS NULL OR char_length(dedication) <= 280),
  resent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE gift_vouchers ENABLE ROW LEVEL SECURITY;

COMMENT ON TABLE gift_vouchers IS
  'Dárkové poukazy weeks.cz: přihláška s řádkem zde je dárek. Jen service role.';
