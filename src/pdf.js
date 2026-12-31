import { jsPDF } from 'jspdf'
export async function make(pages, landscape, raster, font) {
  const pdf = new jsPDF({
    orientation: landscape ? 'landscape' : 'portrait',
    format: 'a4',
    unit: 'pt',
    compress: true,
    putOnlyUsedFonts: true,
  })
  pdf.addFileToVFS('Nunito.ttf', font)
  pdf.addFont('Nunito.ttf', 'Nunito', 'normal')
  pdf.setFont('Nunito')
  for (const [i, page] of pages.entries()) {
    if (i) pdf.addPage()
    const w = pdf.internal.pageSize.width,
      h = pdf.internal.pageSize.height,
      k = w / page.W
    const canvas = await raster(page.base, page, landscape ? 2970 : 2100)
    pdf.addImage(canvas.toDataURL('image/jpeg', 0.95), 'JPEG', 0, 0, w, h)
    const doc = new DOMParser().parseFromString(page.vector, 'image/svg+xml')
    for (const el of doc.querySelectorAll('path,text,image')) {
      const attr = (n) => el.getAttribute(n)
      if (el.localName === 'text') {
        pdf.setFontSize(+attr('font-size') * k)
        pdf.setTextColor(attr('fill'))
        pdf.text(el.textContent, +attr('x') * k, +attr('y') * k, {
          align: { middle: 'center', start: 'left', end: 'right' }[
            attr('text-anchor')
          ],
        })
      } else if (el.localName === 'path') {
        pdf.setDrawColor(attr('stroke'))
        pdf.setLineWidth(+attr('stroke-width') * k)
        pdf.setLineCap(attr('stroke-linecap'))
        pdf.setLineJoin('round')
        pdf.setLineDashPattern(
          attr('stroke-dasharray')
            ? attr('stroke-dasharray')
                .split(' ')
                .map((v) => +v * k)
            : [],
          0,
        )
        const ops = attr('d')
          .match(/[MLC][^MLC]+/g)
          .map((item) => ({
            op: item[0].toLowerCase(),
            c: item
              .slice(1)
              .trim()
              .split(/\s+/)
              .map((n) => +n * k),
          }))
        pdf.path(ops).stroke()
      } else {
        const logo = await raster(
          '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' +
            page.W +
            ' ' +
            page.H +
            '">' +
            el.outerHTML +
            '</svg>',
          page,
          1600,
        )
        pdf.addImage(logo, 'PNG', 0, 0, w, h, undefined, 'FAST')
      }
    }
    const fg = await raster(page.front, page, landscape ? 2800 : 2000)
    pdf.addImage(fg, 'PNG', 0, 0, w, h, undefined, 'FAST')
  }
  return pdf.output('blob')
}
