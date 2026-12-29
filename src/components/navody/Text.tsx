import Link from 'next/link'
import { Fragment, type ReactNode } from 'react'
import { sazba } from '@/components/w2/text'

/** `sazba()` a k tomu jednotky, které se vyskytují jen v návodech. */
export function sazbaNavodu(text: string): string {
  return sazba(text)
    .replace(/(\d) (Ω|kΩ|V|minut\p{L}*|lekc\p{L}*|dílů|milisekund)(?!\p{L})/gu, '$1\u00a0$2')
    .replace(/\b(pin|pinu|lekce|lekci|Uno) (\d)/g, '$1\u00a0$2')
    .replace(/= (\d)/g, '=\u00a0$1')
    .replace(/(\d\.) (ročník)/g, '$1\u00a0$2')
    .replace(/(\d) (až|do) (\d)/g, '$1\u00a0$2\u00a0$3')
    .replace(/od kolika let/g, 'od\u00a0kolika\u00a0let')
}

/**
 * Text návodu s nejmenším možným zápisem: `**tučně**`, `` `kód` ``
 * a `[odkaz](adresa)`. Díky tomu projde každý úsek sazbou (nezlomitelné
 * mezery) – v JSX by se na ni u textu rozsekaného odkazy zapomínalo.
 */
export function Text({ children }: { children: string }) {
  const casti = children.split(/(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g)
  return (
    <>
      {casti.map((c, i) => (
        <Fragment key={i}>{cast(c)}</Fragment>
      ))}
    </>
  )
}

function cast(c: string): ReactNode {
  if (c.startsWith('**')) return <strong>{sazbaNavodu(c.slice(2, -2))}</strong>
  if (c.startsWith('`')) return <code>{c.slice(1, -1)}</code>
  const odkaz = c.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
  if (odkaz) {
    const [, text, adresa] = odkaz
    return adresa.startsWith('/') ? (
      <Link href={adresa}>{sazbaNavodu(text)}</Link>
    ) : (
      <a href={adresa}>{sazbaNavodu(text)}</a>
    )
  }
  return sazbaNavodu(c)
}

export function P({ children }: { children: string }) {
  return (
    <p>
      <Text>{children}</Text>
    </p>
  )
}

export function Seznam({ polozky, cislovany = false }: { polozky: string[]; cislovany?: boolean }) {
  const Znacka = cislovany ? 'ol' : 'ul'
  return (
    <Znacka>
      {polozky.map((p) => (
        <li key={p}>
          <Text>{p}</Text>
        </li>
      ))}
    </Znacka>
  )
}

export function Tabulka({ hlavicka, radky }: { hlavicka: string[]; radky: string[][] }) {
  return (
    <div className="tabulka">
      <table>
        <thead>
          <tr>
            {hlavicka.map((h) => (
              <th key={h} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {radky.map((r) => (
            <tr key={r[0]}>
              {r.map((b, i) => (
                <td key={i}>
                  <Text>{b}</Text>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function Kod({ children, popis }: { children: string; popis: string }) {
  return (
    // tabIndex: delší řádky se na mobilu posouvají, musí to jít i z klávesnice.
    <pre className="navod-kod" tabIndex={0} aria-label={popis}>
      <code>{children}</code>
    </pre>
  )
}
