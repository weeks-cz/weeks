/** @type {import('next').NextConfig} */
const nextConfig = {
  // Dárkový poukaz: react-pdf běží jen na serveru (Node), nebalit ho.
  serverExternalPackages: ['@react-pdf/renderer'],
  // Písma a ilustrace poukazu čte react-pdf z disku — do funkcí, které PDF
  // renderují, se musí přibalit (jinak na Vercelu chybí).
  outputFileTracingIncludes: {
    '/api/poukaz/**/*': [
      './src/lib/poukaz/fonty/**/*',
      './src/lib/poukaz/obrazky/**/*',
      './public/images/weeks-logo.png',
    ],
    '/api/payment/comgate/callback': [
      './src/lib/poukaz/fonty/**/*',
      './src/lib/poukaz/obrazky/**/*',
      './public/images/weeks-logo.png',
    ],
  },
  images: {
    // Next 16 defaults to [75] and rejects other q values — 90 is opt-in for
    // the above-the-fold hero photo.
    qualities: [75, 90],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'cdn.sanity.io',
      },
    ],
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ]
  },
  async redirects() {
    return [
      // Katalog programů a jednodenní tábory splývají do výpisu táborů.
      // Cíl je rovnou `/tabory`, ne `/tabor` — jinak by vznikl řetěz 301 → 301.
      { source: '/program', destination: '/tabory', permanent: true },
      { source: '/tabor-chytrych-technologii', destination: '/tabory', permanent: true },
      { source: '/tabor-3d-tisk', destination: '/tabory', permanent: true },
      { source: '/tabor-iot', destination: '/tabory', permanent: true },
      { source: '/kveten', destination: '/tabory', permanent: true },
      // Vánoční stránka dárku je od konce roku 2026 celoroční. Vedou na ni
      // reklamy; parametry za otazníkem (UTM, fbclid) Next přenáší sám.
      { source: '/vanoce', destination: '/darek', permanent: true },
      // Jednostránkový detail `/tabor` ustoupil třem úrovním pod `/tabory`.
      // Adresa nikdy nebyla v indexu (žila jen na větvi feat/web-2027), takže
      // se tu nic nerozbíjí — pravidlo je tu pro odkazy z náhledů a záložek.
      { source: '/tabor', destination: '/tabory', permanent: true },
      // Placeholder karlovarského léta 2027 se 10. 10. 2026 rozdělil na dva
      // skutečné turnusy (červenec, srpen) — jeho adresa vede na výpis města,
      // kde jsou oba. Stará `/tabor/…` varianta míří rovnou tam, ne přes
      // obecné pravidlo pod ní, aby nevznikl řetěz dvou přesměrování.
      { source: '/tabor/karlovy-vary-leto-2027', destination: '/tabory?mesto=karlovy-vary', permanent: true },
      { source: '/tabory/termin/karlovy-vary-leto-2027', destination: '/tabory?mesto=karlovy-vary', permanent: true },
      // Přejmenování táborů 2026-11-20: 3D tisk v názvu, AI otevřeno. Pražský
      // placeholder `praha-leto-2027` se stal turnusem `praha-2027-3d-tisk`.
      { source: '/tabory/chytre-technologie', destination: '/tabory/3d-tisk-a-elektronika', permanent: true },
      { source: '/tabory/ai', destination: '/tabory/umela-inteligence', permanent: true },
      { source: '/tabor/praha-leto-2027', destination: '/tabory/termin/praha-2027-3d-tisk', permanent: true },
      { source: '/tabory/termin/praha-leto-2027', destination: '/tabory/termin/praha-2027-3d-tisk', permanent: true },
      { source: '/tabor/:slug', destination: '/tabory/termin/:slug', permanent: true },
      // Město přestává být větví webu — karlovarské adresy míří na svůj protějšek,
      // ne plošně na úvodku, ať se neztratí zpětné odkazy ani cíle reklam.
      { source: '/karlovy-vary', destination: '/tabory?mesto=karlovy-vary', permanent: true },
      { source: '/karlovy-vary/letni-primestsky', destination: '/tabory?mesto=karlovy-vary', permanent: true },
      { source: '/karlovy-vary/tabor-chytrych-technologii', destination: '/tabory?mesto=karlovy-vary', permanent: true },
      { source: '/karlovy-vary/o-nas', destination: '/o-nas', permanent: true },
      { source: '/karlovy-vary/kontakt', destination: '/kontakt', permanent: true },
      { source: '/karlovy-vary/gdpr', destination: '/gdpr', permanent: true },
      { source: '/karlovy-vary/podminky', destination: '/podminky', permanent: true },
    ]
  },
}

module.exports = nextConfig
