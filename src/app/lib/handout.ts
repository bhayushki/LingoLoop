// Builds the Phase 1 handout as a real PDF file, fully in the browser.
// Each A4 page is drawn on a canvas (so every script - kana, hangul, hanzi,
// Arabic - uses the device fonts), saved as JPEG, and packed into a small
// PDF with DCTDecode images. No libraries and no server calls.
//
// The handout has the 200 core words, a LingoLoop watermark on every page,
// and no quiz. The quiz is online on LingoLoop.

import { getCourse } from '../../shared/course'

const PAGE_W = 1240 // A4 at 150 dpi
const PAGE_H = 1754
const MARGIN = 84
const WORDS_PER_PAGE = 50
const FONT_STACK =
  '"Space Grotesk Variable", "Plus Jakarta Sans Variable", "Noto Sans", "Noto Sans JP", "Noto Sans KR", "Noto Sans SC", "Noto Sans Arabic", "PingFang SC", "Hiragino Sans", "Malgun Gothic", "Geeza Pro", "Segoe UI", system-ui, sans-serif'
const ACCENT = '#b80f24'
const ACCENT_DARK = '#8c0a1b'
const CREAM = '#fff8f4'
const FG = '#1b1315'
const MUTED = '#65575c'
const FAINT = '#95858b'
const LINE = '#e8dfda'
const SOFT = '#fbf3f1'

type Ctx = CanvasRenderingContext2D

const font = (weight: number, size: number) => `${weight} ${size}px ${FONT_STACK}`

function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + w, y, x + w, y + h, radius)
  ctx.arcTo(x + w, y + h, x, y + h, radius)
  ctx.arcTo(x, y + h, x, y, radius)
  ctx.arcTo(x, y, x + w, y, radius)
  ctx.closePath()
}

/** The LingoLoop geometric loop mark, same shape as the app logo and favicon. */
function drawMark(ctx: Ctx, x: number, y: number, size: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(size / 48, size / 48)
  const bg = ctx.createLinearGradient(0, 0, 48, 48)
  bg.addColorStop(0, '#d01a30')
  bg.addColorStop(1, ACCENT_DARK)
  ctx.fillStyle = bg
  roundRect(ctx, 0, 0, 48, 48, 13)
  ctx.fill()
  ctx.strokeStyle = CREAM
  ctx.lineWidth = 4.2
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  const loop = new Path2D('M13 34V20a7 7 0 0 1 7-7h5a10 10 0 0 1 0 20h-5')
  ctx.stroke(loop)
  ctx.fillStyle = CREAM
  ctx.beginPath()
  ctx.arc(36, 34, 2.7, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

function drawWatermark(ctx: Ctx) {
  ctx.save()
  for (let row = 0; row < 9; row++) {
    for (let col = -1; col < 5; col++) {
      ctx.save()
      ctx.translate(-50 + col * 310 + (row % 2) * 155, -60 + row * 225)
      ctx.rotate(-Math.PI / 7)
      ctx.globalAlpha = 0.055
      drawMark(ctx, 0, 0, 48)
      ctx.fillStyle = ACCENT
      ctx.font = font(800, 23)
      ctx.fillText('LingoLoop', 58, 31)
      ctx.restore()
    }
  }
  ctx.restore()
}

function newPage(): { canvas: HTMLCanvasElement; ctx: Ctx } {
  const canvas = document.createElement('canvas')
  canvas.width = PAGE_W
  canvas.height = PAGE_H
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('This browser cannot draw the handout.')
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, PAGE_W, PAGE_H)
  ctx.textBaseline = 'alphabetic'
  ctx.textAlign = 'left'
  drawWatermark(ctx)
  return { canvas, ctx }
}

function fitText(ctx: Ctx, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text
  let short = text
  while (short.length > 1 && ctx.measureText(`${short}…`).width > maxWidth) short = short.slice(0, -1)
  return `${short.trimEnd()}…`
}

function wrapText(ctx: Ctx, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/)
  const lines: string[] = []
  let line = ''
  for (const word of words) {
    const next = line ? `${line} ${word}` : word
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line)
      line = word
    } else line = next
  }
  if (line) lines.push(line)
  return lines
}

function brandRow(ctx: Ctx, right: string) {
  drawMark(ctx, MARGIN, MARGIN - 12, 34)
  ctx.textAlign = 'left'
  ctx.font = font(800, 23)
  ctx.fillStyle = FG
  const x = MARGIN + 44
  ctx.fillText('Lingo', x, MARGIN + 12)
  ctx.fillStyle = ACCENT
  ctx.fillText('Loop', x + ctx.measureText('Lingo').width, MARGIN + 12)

  ctx.textAlign = 'right'
  ctx.font = font(500, 18)
  ctx.fillStyle = FAINT
  ctx.fillText(right, PAGE_W - MARGIN, MARGIN + 11)
  ctx.textAlign = 'left'
}

function footer(ctx: Ctx, left: string, page: number, total: number) {
  ctx.font = font(500, 16)
  ctx.fillStyle = FAINT
  ctx.textAlign = 'left'
  ctx.fillText(left, MARGIN, PAGE_H - 44)
  ctx.textAlign = 'right'
  ctx.fillText(`Page ${page} of ${total}`, PAGE_W - MARGIN, PAGE_H - 44)
  ctx.textAlign = 'left'
}

function drawWordsPage(langLabel: string, deckTitle: string, language: string, pageIndex: number, pageCount: number) {
  const course = getCourse(language)
  const total = course.words.length
  const from = pageIndex * WORDS_PER_PAGE
  const pageWords = course.words.slice(from, from + WORDS_PER_PAGE)
  const { canvas, ctx } = newPage()
  const width = PAGE_W - MARGIN * 2
  brandRow(ctx, 'Comprehensible input · Phase 1')

  ctx.fillStyle = FG
  ctx.font = font(800, 60)
  ctx.fillText(fitText(ctx, `${langLabel} core words`, width), MARGIN, MARGIN + 112)

  ctx.fillStyle = MUTED
  ctx.font = font(500, 22)
  const subtitle = pageIndex === 0 ? `${deckTitle} · ${total} words that build the language` : `Words ${from + 1}–${from + pageWords.length} of ${total}`
  ctx.fillText(fitText(ctx, subtitle, width), MARGIN, MARGIN + 148)

  let y = MARGIN + 176
  if (pageIndex === 0) {
    const intro =
      'Read each word out loud. Cover the meaning, then say it. The translation quiz is online on LingoLoop, not in this handout. After the quiz, LingoLoop shows a correction report.'
    ctx.font = font(500, 21)
    const introLines = wrapText(ctx, intro, width - 56)
    const tipLines = wrapText(ctx, course.tip, width - 56)
    const boxH = 42 + introLines.length * 29 + 9 + tipLines.length * 29 + 22
    roundRect(ctx, MARGIN, y, width, boxH, 22)
    ctx.fillStyle = SOFT
    ctx.fill()
    ctx.fillStyle = ACCENT
    ctx.font = font(700, 15)
    ctx.fillText('HOW TO USE THIS HANDOUT', MARGIN + 28, y + 32)
    ctx.fillStyle = FG
    ctx.font = font(500, 21)
    let ty = y + 62
    for (const line of introLines) {
      ctx.fillText(line, MARGIN + 28, ty)
      ty += 29
    }
    ty += 9
    ctx.fillStyle = MUTED
    for (const line of tipLines) {
      ctx.fillText(line, MARGIN + 28, ty)
      ty += 29
    }
    y += boxH + 28
  } else {
    y = MARGIN + 180
  }

  // Word table: two columns per page.
  const colGap = 46
  const colW = (width - colGap) / 2
  const rows = Math.ceil(pageWords.length / 2)
  const footerTop = PAGE_H - MARGIN - 24
  const rowH = (footerTop - y) / rows
  pageWords.forEach((word, i) => {
    const col = Math.floor(i / rows)
    const row = i % rows
    const x = MARGIN + col * (colW + colGap)
    const ry = y + row * rowH
    const number = from + i + 1
    ctx.strokeStyle = LINE
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(x, ry + rowH - 1)
    ctx.lineTo(x + colW, ry + rowH - 1)
    ctx.stroke()

    ctx.fillStyle = FAINT
    ctx.font = font(600, 14)
    ctx.fillText(String(number).padStart(3, '0'), x, ry + rowH * 0.43)

    const textX = x + 38
    const textW = colW - 38
    ctx.fillStyle = FG
    ctx.font = font(700, 23)
    ctx.fillText(fitText(ctx, word.term, textW), textX, ry + rowH * 0.43)

    ctx.fillStyle = MUTED
    ctx.font = font(500, 16)
    ctx.fillText(fitText(ctx, `${word.say} · ${word.meaning}`, textW), textX, ry + rowH * 0.83)
  })

  footer(ctx, `LingoLoop · ${total}-word handout · quiz online`, pageIndex + 1, pageCount)
  return canvas
}

function canvasToJpeg(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Could not make the PDF handout.'))
          return
        }
        blob.arrayBuffer().then((buffer) => resolve(new Uint8Array(buffer)), reject)
      },
      'image/jpeg',
      0.92,
    )
  })
}

function assemblePdf(images: Uint8Array[]): Blob {
  const encoder = new TextEncoder()
  const chunks: Uint8Array[] = []
  let length = 0
  const push = (part: string | Uint8Array) => {
    const bytes = typeof part === 'string' ? encoder.encode(part) : part
    chunks.push(bytes)
    length += bytes.length
  }
  push('%PDF-1.4\n')
  const offsets: number[] = []
  const begin = (n: number) => {
    offsets[n] = length
    push(`${n} 0 obj\n`)
  }
  const end = () => push('\nendobj\n')

  // A4 in points.
  const PW = 595.28
  const PH = 841.89
  const kids = images.map((_, i) => `${3 + i * 3} 0 R`).join(' ')
  begin(1)
  push('<< /Type /Catalog /Pages 2 0 R >>')
  end()
  begin(2)
  push(`<< /Type /Pages /Kids [${kids}] /Count ${images.length} >>`)
  end()

  images.forEach((img, i) => {
    const pageNo = 3 + i * 3
    const contentNo = 4 + i * 3
    const imageNo = 5 + i * 3
    begin(pageNo)
    push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /XObject << /Im0 ${imageNo} 0 R >> >> /Contents ${contentNo} 0 R >>`)
    end()
    const content = `q ${PW} 0 0 ${PH} 0 0 cm /Im0 Do Q`
    begin(contentNo)
    push(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`)
    end()
    begin(imageNo)
    push(
      `<< /Type /XObject /Subtype /Image /Width ${PAGE_W} /Height ${PAGE_H} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${img.length} >>\nstream\n`,
    )
    push(img)
    push('\nendstream')
    end()
  })

  const maxObj = 2 + images.length * 3
  const xrefAt = length
  let xref = `xref\n0 ${maxObj + 1}\n0000000000 65535 f \n`
  for (let n = 1; n <= maxObj; n++) xref += `${String(offsets[n]).padStart(10, '0')} 00000 n \n`
  push(xref)
  push(`trailer\n<< /Size ${maxObj + 1} /Root 1 0 R >>\nstartxref\n${xrefAt}\n%%EOF\n`)
  return new Blob(chunks as unknown as BlobPart[], { type: 'application/pdf' })
}

export async function makeHandoutPdf(deckTitle: string, language: string, langLabel: string): Promise<Blob> {
  try {
    await document.fonts?.load(font(700, 23), 'hola')
    await document.fonts?.ready
  } catch {
    /* system fonts are fine */
  }
  const total = getCourse(language).words.length
  const pageCount = Math.max(1, Math.ceil(total / WORDS_PER_PAGE))
  const pages: HTMLCanvasElement[] = []
  for (let i = 0; i < pageCount; i++) pages.push(drawWordsPage(langLabel, deckTitle, language, i, pageCount))
  const images: Uint8Array[] = []
  for (const page of pages) images.push(await canvasToJpeg(page))
  return assemblePdf(images)
}

/** Builds the handout and starts a browser download. Returns the file size in bytes. */
export async function downloadHandout(deckTitle: string, language: string, langLabel: string): Promise<number> {
  const blob = await makeHandoutPdf(deckTitle, language, langLabel)
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `lingoloop-${langLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-200-words.pdf`
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 5000)
  return blob.size
}
