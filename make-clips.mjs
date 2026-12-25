import { readFileSync, mkdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
const data = JSON.parse(readFileSync('web/catalog.json'))
mkdirSync('web/clips', { recursive: true })
const font =
  process.env.FONT || '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
const palette = ['5140a2', '04655d', 'a13c2b', '224785']
for (const [id, [title, cat, tags, points, examples]] of data.entries()) {
  const draw = (t, x, y, size, color = 'white', extra = '') =>
    `drawtext=fontfile='${font}':text='${t}':fontcolor=${color}:fontsize=${size}:x=${x}:y=${y}${extra}`
  const filters = [
    draw(cat.toUpperCase() + '    /    REELWISE', 42, 32, 17, 'white@0.78'),
    draw(title, 42, 75, 27),
  ]
  for (let i = 0; i < 3; i++) {
    const span = `:enable='between(t,${i * 5},${i * 5 + 4.99})'`
    filters.push(
      draw('0' + (i + 1), '42', 155, 48, '0xe9ef97', span),
      draw(points.split('|')[i], 132, 166, 29, 'white', span),
      draw(examples.split('|')[i], 42, 251, 23, 'white@0.94', span),
    )
  }
  filters.push('drawbox=x=40:y=338:w=560:h=5:color=white@0.2:t=fill')
  for (let i = 0; i < 15; i++)
    filters.push(
      `drawbox=x=${40 + 37 * i}:y=338:w=33:h=5:color=0xe9ef97:t=fill:enable='gte(t,${i})'`,
    )
  execFileSync('ffmpeg', [
    '-v',
    'error',
    '-y',
    '-f',
    'lavfi',
    '-i',
    `color=0x${palette[Math.floor(id / 3)]}:s=640x360:r=8:d=15`,
    '-vf',
    filters.join(','),
    '-an',
    '-c:v',
    'libx264',
    '-threads',
    '2',
    '-pix_fmt',
    'yuv420p',
    '-movflags',
    '+faststart',
    `web/clips/${id}.mp4`,
  ])
}
