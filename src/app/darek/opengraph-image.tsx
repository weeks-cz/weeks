import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ImageResponse } from 'next/og'

/**
 * Náhled `/darek` pro sdílení. Písmo a obrázek se čtou z disku při buildu
 * (stránka je statická). Obrázek je JPEG ze složky poukazu, protože satori
 * neumí WebP. Text stojí vedle ilustrace, ne přes ni.
 */
export const alt = 'Tábor jako dárek: týden letního IT tábora a poukaz v PDF'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

const KOREN = join(process.cwd(), 'src', 'lib', 'poukaz')

export default async function OgDarek() {
  const [tucne, polotucne, robot] = await Promise.all([
    readFile(join(KOREN, 'fonty', 'outfit-800.ttf')),
    readFile(join(KOREN, 'fonty', 'outfit-600.ttf')),
    readFile(join(KOREN, 'obrazky', 'robot-celorocni.jpg')),
  ])

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 60px 0 72px',
          background: 'linear-gradient(150deg, #17154a 0%, #2b2783 100%)',
          fontFamily: 'Outfit',
          color: '#ffffff',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', width: 470 }}>
          <div style={{ display: 'flex', fontSize: 28, fontWeight: 600, color: '#a5f3fc' }}>weeks.cz</div>
          <div style={{ display: 'flex', fontSize: 88, fontWeight: 800, lineHeight: 1.02, letterSpacing: -2, marginTop: 18 }}>
            Tábor jako dárek
          </div>
          <div style={{ display: 'flex', fontSize: 30, fontWeight: 600, lineHeight: 1.35, marginTop: 26, color: '#d3d5e0' }}>
            {'Týden letního IT tábora pro děti 9–15\u00a0let. Poukaz v\u00a0PDF hned po zaplacení.'}
          </div>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- satori, ne HTML stránky */}
        <img
          src={`data:image/jpeg;base64,${robot.toString('base64')}`}
          width={564}
          height={376}
          style={{ borderRadius: 28 }}
        />
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: 'Outfit', data: tucne, weight: 800, style: 'normal' },
        { name: 'Outfit', data: polotucne, weight: 600, style: 'normal' },
      ],
    }
  )
}
