import { Page, View, Text, Image, Svg, Line } from '@react-pdf/renderer'
import { sazbaPdf, type PoukazData } from '../data'
import { B, logo, obrazek, Rastr, Prechod, KresbaDilna, Fajfka, Linky, Stitek, Radky, velikostJmena } from './styl'

/**
 * Přáníčko A5: dvě strany A4 na šířku, tisk oboustranně s otočením podél
 * krátké strany, pak přeložit napůl.
 *
 * Strana 1 (venku): vlevo zadní strana (kontakt, číslo), vpravo obálka s dárkem.
 * Strana 2 (uvnitř): vlevo o táboře, vpravo jméno a věnování na jemném vzoru.
 */
const W = 841.89
const H = 595.28
const POL = W / 2
const OKRAJ = 36

export function Skladaci({ d }: { d: PoukazData }) {
  const vanocni = d.edice === 'vanocni'
  const darek = obrazek(vanocni ? 'darek' : 'darek-celorocni')
  const vzor = obrazek(vanocni ? 'vzor' : 'vzor-celorocni')
  const uvnitr = obrazek(vanocni ? 'stromek' : 'raketa')
  return (
    <>
      {/* ── Venku ─────────────────────────────────────────────── */}
      <Page size="A4" orientation="landscape" style={{ fontFamily: 'DM Sans', color: B.ink, flexDirection: 'row' }}>
        {/* Zadní strana */}
        <View style={{ width: POL, height: H, position: 'relative', padding: OKRAJ }}>
          <Rastr sirka={POL} vyska={H} pruhlednost={0.06} />
          <View style={{ marginTop: 'auto', alignItems: 'center' }}>
            <Image src={logo()} style={{ width: 52, height: 35 }} />
            <Text style={{ fontFamily: 'Outfit', fontWeight: 800, fontSize: 20, color: B.primary900, marginTop: 8 }}>Weeks</Text>
            <Text style={{ fontSize: 9.5, color: B.muted, marginTop: 6, textAlign: 'center', lineHeight: 1.45, width: 230 }}>
              {sazbaPdf('Letní příměstské IT tábory pro děti v Praze a Karlových Varech.')}
            </Text>
            <Text style={{ fontFamily: 'Outfit', fontWeight: 700, fontSize: 12, color: B.primary, marginTop: 14 }}>{d.web}</Text>
            <Text style={{ fontSize: 8.5, color: B.muted, marginTop: 3 }}>
              {d.email} · {d.telefon}
            </Text>
          </View>
          <View style={{ marginTop: 'auto', alignItems: 'center' }}>
            <Text style={{ fontSize: 7.5, color: B.muted }}>Číslo objednávky</Text>
            <Text style={{ fontFamily: 'Outfit', fontWeight: 700, fontSize: 11, letterSpacing: 0.6 }}>{d.cislo}</Text>
          </View>
        </View>

        {/* Obálka: bílá, nadpis nahoře, dárek dole, přechodový pruh u spodní hrany */}
        <View style={{ width: POL, height: H, position: 'relative' }}>
          <View style={{ paddingTop: OKRAJ + 4, paddingHorizontal: OKRAJ + 4 }}>
            <Text style={{ fontFamily: 'Outfit', fontWeight: 700, fontSize: 10, color: B.accent700, letterSpacing: 2.2, textTransform: 'uppercase' }}>
              {vanocni ? 'Weeks · pod stromeček' : 'Weeks · letní IT tábory'}
            </Text>
            <Text style={{ fontFamily: 'Outfit', fontWeight: 800, fontSize: 40, lineHeight: 1, color: B.primary900, letterSpacing: -0.8, marginTop: 10 }}>
              Dárkový poukaz
            </Text>
            <Text style={{ fontFamily: 'Outfit', fontWeight: 600, fontSize: 13.5, color: B.primary, marginTop: 7 }}>
              na týden letního IT tábora
            </Text>
            {d.recipientName && (
              <Text style={{ fontFamily: 'Outfit', fontWeight: 700, fontSize: 14, color: B.ink, marginTop: 10 }}>Pro: {d.recipientName}</Text>
            )}
          </View>
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 22 }}>
            {darek ? (
              <Image src={darek} style={{ width: 300, height: 330, objectFit: 'contain' }} />
            ) : (
              <View style={{ width: 280, height: 220, position: 'relative' }}>
                <Prechod sirka={280} vyska={220} id="nahradaObalka" zaobleni={18} />
                <View style={{ position: 'absolute', top: 20, left: 20 }}>
                  <KresbaDilna sirka={240} vyska={180} />
                </View>
              </View>
            )}
          </View>
          <View style={{ position: 'absolute', left: 0, bottom: 0, width: POL, height: 12 }}>
            <Prechod sirka={POL} vyska={12} id="pruhObalka" />
          </View>
        </View>
        <Ohyb />
      </Page>

      {/* ── Uvnitř ────────────────────────────────────────────── */}
      <Page size="A4" orientation="landscape" style={{ fontFamily: 'DM Sans', color: B.ink, flexDirection: 'row' }}>
        {/* Levá vnitřní strana: o táboře */}
        <View style={{ width: POL, height: H, padding: OKRAJ + 4, backgroundColor: B.tint }}>
          <Stitek barva={B.primary}>Co je v poukazu</Stitek>
          <Text style={{ fontFamily: 'Outfit', fontWeight: 800, fontSize: 22, lineHeight: 1.12, color: B.primary900, marginTop: 4, letterSpacing: -0.3 }}>
            {d.taborNazev}
          </Text>
          <View style={{ marginTop: 16 }}>
            <Radek stitek="Termín" text={d.termin} />
            <Radek stitek="Místo" text={d.misto} />
            <Radek stitek="Kdy" text={d.provoz} />
          </View>
          <Text style={{ fontFamily: 'Outfit', fontWeight: 700, fontSize: 12, color: B.primary900, marginTop: 18, marginBottom: 7 }}>
            Co dítě na táboře čeká
          </Text>
          {d.coCeka.map((bod, i) => (
            <View key={i} style={{ flexDirection: 'row', marginBottom: 5, alignItems: 'flex-start' }}>
              <View style={{ marginTop: 1.5 }}>
                <Fajfka />
              </View>
              <Text style={{ fontSize: 10, lineHeight: 1.4, marginLeft: 7, flex: 1 }}>{bod}</Text>
            </View>
          ))}
          {d.odnese && (
            <View style={{ flexDirection: 'row', marginTop: 1, alignItems: 'flex-start' }}>
              <View style={{ marginTop: 1.5 }}>
                <Fajfka barva={B.cta} />
              </View>
              <Text style={{ fontSize: 10, lineHeight: 1.4, marginLeft: 7, flex: 1 }}>
                <Text style={{ fontWeight: 700 }}>Odnese si: </Text>
                {d.odnese}
              </Text>
            </View>
          )}
          {uvnitr && (
            // Ilustrace má bílý podklad: na tónované ploše stojí ve vlastní bílé
            // kartičce, ne jako bílý obdélník.
            <View style={{ marginTop: 'auto', alignSelf: 'center', backgroundColor: '#ffffff', borderRadius: 14, padding: 8 }}>
              <Image src={uvnitr} style={{ width: 116, height: 136, objectFit: 'contain' }} />
            </View>
          )}
          <Text style={{ fontSize: 7.5, color: B.muted, marginTop: uvnitr ? 12 : 'auto', lineHeight: 1.4 }}>
            {sazbaPdf('Poukaz je zaplacený a platí pro uvedený termín. Podrobnosti před táborem pošleme e-mailem tomu, kdo poukaz objednal.')}
          </Text>
        </View>

        {/* Pravá vnitřní strana: pro koho, věnování, od koho */}
        <View style={{ width: POL, height: H, position: 'relative' }}>
          {vzor ? (
            // vzor.jpg je oříznutý přesně na poměr poloviny listu: react-pdf
            // u objectFit „cover“ obrázek neořízne a ten pak přetekl přes
            // přehyb do levé strany i za pravý okraj.
            <Image src={vzor} style={{ position: 'absolute', top: 0, left: 0, width: POL, height: H, opacity: 0.9 }} />
          ) : (
            <Rastr sirka={POL} vyska={H} pruhlednost={0.05} />
          )}
          <View style={{ position: 'absolute', top: 26, left: 26, width: POL - 52, height: H - 52, backgroundColor: '#ffffff', borderRadius: 16, borderWidth: 1, borderColor: '#dfe2f0', padding: 24 }}>
            <Stitek barva={B.primary}>Pro</Stitek>
            {d.recipientName ? (
              <Text style={{ fontFamily: 'Outfit', fontWeight: 700, fontSize: velikostJmena(d.recipientName, 26), lineHeight: 1.1, color: B.primary900, marginTop: 2 }}>
                {d.recipientName}
              </Text>
            ) : (
              <View style={{ marginTop: 4 }}>
                <Linky pocet={1} rozestup={32} />
              </View>
            )}
            <View style={{ marginTop: 22 }}>
              <Stitek barva={B.primary}>Věnování</Stitek>
              {d.dedication ? (
                <View style={{ marginTop: 4 }}>
                  <Radky text={d.dedication} style={{ fontSize: 13, lineHeight: 1.55, fontStyle: 'italic' }} />
                </View>
              ) : (
                <Linky pocet={6} rozestup={27} />
              )}
            </View>
            <View style={{ marginTop: 'auto', flexDirection: 'row', alignItems: 'flex-end' }}>
              <Text style={{ fontSize: 9, color: B.muted, marginRight: 8, marginBottom: 2 }}>Od</Text>
              <View style={{ flex: 1 }}>
                <Linky pocet={1} rozestup={26} />
              </View>
            </View>
          </View>
        </View>
        <Ohyb />
      </Page>
    </>
  )
}

function Radek({ stitek, text }: { stitek: string; text: string }) {
  return (
    <View style={{ flexDirection: 'row', marginBottom: 5 }}>
      <Text style={{ width: 54, fontSize: 8, fontWeight: 700, color: B.muted, textTransform: 'uppercase', letterSpacing: 0.9, marginTop: 2 }}>
        {stitek}
      </Text>
      <Text style={{ flex: 1, fontFamily: 'Outfit', fontWeight: 600, fontSize: 12 }}>{text}</Text>
    </View>
  )
}

/** Značky přehybu nahoře a dole uprostřed listu. */
function Ohyb() {
  return (
    <View style={{ position: 'absolute', top: 0, left: 0, width: W, height: H }}>
    <Svg width={W} height={H}>
      <Line x1={POL} y1={0} x2={POL} y2={14} stroke="#9aa0b4" strokeWidth={0.6} strokeDasharray="2 2" />
      <Line x1={POL} y1={H - 14} x2={POL} y2={H} stroke="#9aa0b4" strokeWidth={0.6} strokeDasharray="2 2" />
    </Svg>
    </View>
  )
}
