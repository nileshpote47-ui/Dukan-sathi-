import qrcode from 'qrcode-generator'

/*
 * The Review QR (Phase 10, Stage D): made only from the owner's saved Google review link. Pure: the same link always
 * gives the same picture. Dark squares on white with a quiet border (4 modules), error correction M.
 */

export interface QrMatrix {
  size: number
  dark: (row: number, col: number) => boolean
}

export function qrMatrix(text: string): QrMatrix {
  const qr = qrcode(0, 'M')
  qr.addData(text, 'Byte')
  qr.make()
  return { size: qr.getModuleCount(), dark: (row, col) => qr.isDark(row, col) }
}

const QUIET = 4

/** An SVG of the QR code (one path, crisp edges), `pixels` wide. */
export function qrSvg(text: string, pixels = 512): string {
  const { size, dark } = qrMatrix(text)
  const total = size + QUIET * 2
  let d = ''
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      if (dark(row, col)) d += `M${col + QUIET} ${row + QUIET}h1v1h-1z`
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="${pixels}" height="${pixels}" shape-rendering="crispEdges"><rect width="${total}" height="${total}" fill="#ffffff"/><path d="${d}" fill="#000000"/></svg>`
}
