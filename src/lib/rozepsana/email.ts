import { esc, layout } from '../email'
import { formatDatumCs, pragueIsoDate } from '../dates'
import { SITE } from '../site'
import { PLATNOST_DNI, type DruhEmailu } from './pravidla'

/**
 * E-maily k rozepsané přihlášce. Jen věcně: co je rozepsané, odkaz, smazání,
 * kontakt. Bez nabídek, slev a tlaku.
 *
 * Jméno, telefon ani adresa rodiče v e-mailu schválně nejsou: adresu mohl
 * zadat někdo jiný nebo s překlepem a zpráva by je prozradila cizímu.
 *
 * Token je za `#`. Tuhle část adresy prohlížeč neposílá na server, takže se
 * nedostane do logu ani do hlavičky Referer.
 */
const nbsp = (s: string) => s.replace(/ /g, '\u00a0')

export interface RozepsanaEmailParams {
  druh: DruhEmailu
  programName: string
  /** ISO datum začátku a konce turnusu. */
  start: string
  end: string
  locationName: string
  darek: boolean
  odkaz: string
  /** Kdy se rozepsaná přihláška smaže (ISO čas). */
  platiDo: string
}

export function buildRozepsanaEmail(p: RozepsanaEmailParams): { subject: string; html: string } {
  const dokoncit = `${SITE.url}/registrace/pokracovat#${p.odkaz}`
  const smazat = `${SITE.url}/registrace/smazat#${p.odkaz}`
  // Poslední celý den platnosti: v den smazání odkaz přestane platit během dne.
  const posledniDen = nbsp(formatDatumCs(pragueIsoDate(new Date(new Date(p.platiDo).getTime() - 86_400_000))))
  const termin = `${nbsp(formatDatumCs(p.start))}\u00a0– ${nbsp(formatDatumCs(p.end))}`
  const radek = (co: string, hodnota: string) =>
    `<tr><td style="padding:6px 12px 6px 0;color:#64748b;vertical-align:top;">${co}</td><td style="padding:6px 0;text-align:right;font-weight:600;">${esc(hodnota)}</td></tr>`

  const uvod =
    p.druh === 'prvni'
      ? 'na weeks.cz máte rozepsanou přihlášku na tábor. Uložili jsme kontakt z\u00a0prvního kroku, zbytek můžete doplnit, až se vám to bude hodit.'
      : 'připomínáme rozepsanou přihlášku na tábor na weeks.cz. Další připomenutí už k\u00a0ní posílat nebudeme.'

  const body = `
    <p>Dobrý den,</p>
    <p>${uvod}</p>
    <table style="width:100%;border-collapse:collapse;margin:16px 0;font-size:14px;">
      ${radek('Tábor', p.programName.replace(/ ([a-z]) /g, ' $1\u00a0'))}
      ${radek('Termín', termin)}
      ${radek('Město', p.locationName)}
      ${p.darek ? radek('Přihláška', 'jako dárek') : ''}
    </table>
    <p style="text-align:center;margin:24px 0;">
      <a href="${esc(dokoncit)}" style="display:inline-block;background:#4f46e5;color:#fff;text-decoration:none;font-weight:600;padding:12px 28px;border-radius:10px;">Dokončit přihlášku</a>
    </p>
    <p><strong>Rozepsaná přihláška nedrží místo.</strong> Místo je vaše až po odeslání přihlášky a\u00a0zaplacení zálohy nebo celé ceny.</p>
    <p style="font-size:14px;color:#475569;">Odkaz platí do ${posledniDen}. Nedokončenou přihlášku po ${PLATNOST_DNI}\u00a0dnech sami smažeme. Odkaz nepřeposílejte, otevře váš kontakt z\u00a0prvního kroku.</p>
    <p style="font-size:14px;color:#475569;">Nechcete pokračovat, nebo jste přihlášku nevyplňovali vy? <a href="${esc(smazat)}" style="color:#4f46e5;">Smazat rozepsanou přihlášku</a></p>
    <p style="font-size:14px;color:#475569;">Dotazy: <a href="mailto:${SITE.email}" style="color:#4f46e5;">${SITE.email}</a>, <span style="white-space:nowrap;">${nbsp(SITE.phone)}</span></p>
    <p>S\u00a0pozdravem,<br>tým Weeks</p>`

  return {
    subject:
      p.druh === 'prvni' ? 'Rozepsaná přihláška na tábor – odkaz na dokončení' : 'Připomenutí: rozepsaná přihláška na tábor',
    html: layout('Rozepsaná přihláška', body),
  }
}
