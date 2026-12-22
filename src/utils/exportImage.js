import html2canvas from 'html2canvas'

/**
 * Capture a DOM node as a crisp, high-resolution PNG and trigger download.
 * Automatically awaits web fonts and clamps scale to avoid browser canvas limits.
 */
export async function exportNodeToPng(
  node,
  filename = 'randomizen-export.png',
  { scale = 3, backgroundColor = '#080E21' } = {}
) {
  if (!node) return false

  try {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready
    }

    // Give layout / SVG / web fonts a couple of frames to settle
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))

    const rect = node.getBoundingClientRect()
    const width = Math.ceil(Math.max(rect.width, node.scrollWidth || 0, 1))
    const height = Math.ceil(Math.max(rect.height, node.scrollHeight || 0, 1))

    // Clamp scale so total canvas dimensions stay safely under browser limits (~8000px)
    const maxDim = Math.max(width, height)
    const safeScale = Math.max(1.5, Math.min(scale, Math.floor(8000 / maxDim) || 1.5))

    const canvas = await html2canvas(node, {
      backgroundColor,
      scale: safeScale,
      useCORS: true,
      logging: false,
      x: 0,
      y: 0,
      width,
      height,
      windowWidth: width + 64,
      windowHeight: height + 64,
      scrollX: 0,
      scrollY: 0,
    })

    await new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error('Failed to generate PNG blob'))
            return
          }
          const url = URL.createObjectURL(blob)
          const link = document.createElement('a')
          link.download = filename
          link.href = url
          document.body.appendChild(link)
          link.click()
          document.body.removeChild(link)
          setTimeout(() => URL.revokeObjectURL(url), 1000)
          resolve()
        },
        'image/png',
        1.0
      )
    })

    return true
  } catch (err) {
    console.error('Export gambar gagal:', err)
    return false
  }
}

/**
 * Mounts an offscreen export-optimized DOM tree, captures it at high-DPI,
 * downloads the PNG, and cleans up the temporary node.
 */
export async function exportWithOffscreenContainer(
  buildElement,
  filename,
  options = {}
) {
  const host = document.createElement('div')
  host.style.position = 'absolute'
  host.style.left = '-99999px'
  host.style.top = '0px'
  host.style.width = 'max-content'
  host.style.zIndex = '-1'
  host.style.pointerEvents = 'none'
  host.style.opacity = '1'

  const content = buildElement()
  host.appendChild(content)
  document.body.appendChild(host)

  try {
    return await exportNodeToPng(content, filename, options)
  } finally {
    if (host.parentNode) {
      host.parentNode.removeChild(host)
    }
  }
}

export function formatExportTimestamp() {
  const now = new Date()
  return now.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}
