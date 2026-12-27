// Each comparison stays in place while the presenter changes one variable.
for (const controls of document.querySelectorAll('.practice .controls')) {
  const section = controls.closest('section')
  const buttons = controls.querySelectorAll('button')
  for (const button of buttons) {
    button.addEventListener('keydown', event => {
      if (event.key === ' ') event.stopPropagation()
    })
    button.addEventListener('click', () => {
      for (const option of buttons) option.setAttribute('aria-pressed', String(option === button))
      if (button.dataset.workspace) controls.closest('.workspace-demo').dataset.background = button.dataset.workspace
      if (button.dataset.image) {
        const image = section.querySelector('.sample img')
        image.src = 'img/' + button.dataset.image + '.webp'
        image.alt = button.dataset.caption
        section.querySelector('.sample figcaption').textContent = button.dataset.caption
      }
    })
  }
}

// Projector view for the small German labels in the original application panels.
const panelView = document.createElement('dialog')
panelView.className = 'panel-view'
panelView.setAttribute('aria-label', 'Bedienfeld in Großansicht')
panelView.innerHTML = '<img alt=""><button type="button">Schließen</button>'
document.body.append(panelView)
panelView.addEventListener('click', () => panelView.close())
panelView.addEventListener('keydown', event => event.stopPropagation())

for (const image of document.querySelectorAll('.sample img')) {
  if (!/\/(lr-[\w-]+|ps-(regler|maske|verlauf-panel))\.webp$/.test(image.getAttribute('src'))) continue
  const zoom = document.createElement('button')
  zoom.type = 'button'
  zoom.className = 'panel-zoom'
  zoom.title = 'Bedienfeld vergrößern'
  zoom.setAttribute('aria-label', image.alt + ' · Bedienfeld vergrößern')
  image.replaceWith(zoom)
  zoom.append(image)
  zoom.addEventListener('keydown', event => {
    if (event.key === ' ') event.stopPropagation()
  })
  zoom.addEventListener('click', () => {
    const enlarged = panelView.querySelector('img')
    enlarged.src = image.src
    enlarged.alt = image.alt
    panelView.showModal()
  })
}

// The local photos are catalog previews or color sources. Only the intermediate
// teaching views use simplified browser calculations.
function drawBrushMask(context, figure, excludePerson) {
  const { width, height } = context.canvas
  const road = height > width
  const mask = document.createElement('canvas')
  mask.width = width
  mask.height = height
  const brush = mask.getContext('2d')
  const radius = (road ? 0.24 : 0.1645) * Math.min(width, height)
  for (const [x, y] of JSON.parse(figure.dataset.strokes)) {
    const cx = x * width
    const cy = y * height
    const tip = brush.createRadialGradient(cx, cy, 0, cx, cy, radius)
    tip.addColorStop(0, 'rgba(255,24,18,.62)')
    tip.addColorStop(1, 'rgba(255,24,18,0)')
    brush.fillStyle = tip
    brush.fillRect(cx - radius, cy - radius, radius * 2, radius * 2)
  }
  if (excludePerson) {
    // Approximate silhouette in the upright preview of DSC07073.
    brush.globalCompositeOperation = 'destination-out'
    brush.scale(width / 190, height / 285)
    brush.fillStyle = '#000'
    brush.fill(new Path2D('M90 211 Q94 209 95 215 L100 220 104 227 102 230 98 225 99 235 96 236 96 246 93 246 92 235 89 230 86 228 87 221 91 218Z'))
  }
  context.globalAlpha = 0.7
  context.drawImage(mask, 0, 0)
  context.globalAlpha = 1
}

function toneCurve(value, mode) {
  // Preserve the middle of the scale while bending one or both ends.
  if (mode === 'lift' || mode === 'both') value += 53 * Math.max(0, 1 - value / 98) ** 2
  if (mode === 'lower' || mode === 'both') value -= 53 * Math.max(0, (value - 157) / 98) ** 2
  return value
}

function drawCurve(canvas, mode) {
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#292929'
  ctx.fillRect(0, 0, 360, 360)
  ctx.strokeStyle = '#666'
  ctx.lineWidth = 1
  ctx.beginPath()
  for (let i = 20; i <= 340; i += 80) {
    ctx.moveTo(i, 20)
    ctx.lineTo(i, 340)
    ctx.moveTo(20, i)
    ctx.lineTo(340, i)
  }
  ctx.moveTo(20, 340)
  ctx.lineTo(340, 20)
  ctx.stroke()
  const x = value => 20 + value * 320 / 255
  const y = value => 340 - toneCurve(value, mode) * 320 / 255
  ctx.strokeStyle = 'white'
  ctx.lineWidth = 4
  ctx.beginPath()
  for (let value = 0; value <= 255; value++) ctx.lineTo(x(value), y(value))
  ctx.stroke()
  for (const value of [0, 98, 157, 255]) {
    ctx.fillStyle = toneCurve(value, mode) === value ? 'white' : '#ffd065'
    ctx.beginPath()
    ctx.arc(x(value), y(value), 8, 0, Math.PI * 2)
    ctx.fill()
  }
}

function illustrate(figure, image, mode) {
  const canvas = figure.querySelector('canvas')
  const width = canvas.width = image.naturalWidth
  const height = canvas.height = image.naturalHeight
  const context = canvas.getContext('2d')
  context.drawImage(image, 0, 0)
  if (mode === 'paint' || mode === 'exclude') {
    drawBrushMask(context, figure, mode === 'exclude')
    return
  }
  const pixels = context.getImageData(0, 0, width, height)
  const data = pixels.data
  const clamp = value => Math.max(0, Math.min(1, value))
  for (let i = 0; i < data.length; i += 4) {
    const red = data[i], green = data[i + 1], blue = data[i + 2]
    const gray = 0.2126 * red + 0.7152 * green + 0.0722 * blue
    const y = Math.floor(i / 4 / width) / height
    const x = (i / 4 % width) / width
    let value = gray
    let mask = 0
    switch (mode) {
      case 'gray': break
      case 'desaturate': value = (Math.min(red, green, blue) + Math.max(red, green, blue)) / 2; break
      case 'red': value += (red - green) * 0.45; break
      case 'warm': value += (red - blue) * 0.42; break
      case 'cool': value -= (red - blue) * 0.42; break
      case 'blue':
      case 'wall':
        value -= Math.max(0, blue - red) * 0.62
        if (mode === 'wall') value += Math.max(0, red - blue) * 1.15
        break
      case 'sepia':
        data[i] = gray * 1.08
        data[i + 1] = gray
        data[i + 2] = gray * 0.81
        continue
      case 'select':
        if (red > green * 1.45 && red > blue * 1.4) continue
        break
      case 'clip':
        if (gray > 239 || gray < 16) {
          data[i] = gray > 239 ? 255 : 0
          data[i + 1] = 0
          data[i + 2] = gray < 16 ? 255 : 0
          continue
        }
        break
      case 'white': value = gray > 239 ? 255 : 0; break
      case 'black': value = gray < 16 ? 0 : 255; break
      case 'lift':
      case 'lower':
      case 'both':
        value = toneCurve(gray, mode)
        break
      case 'background':
        // The bright window to the left of the couple.
        mask = clamp((0.26 - x - 0.1 * y) * 30) * clamp((gray - 50) / 72)
        break
      case 'brown': mask = clamp((red - green - 13) / 24) * clamp((green - blue) / 19); break
      case 'luma': mask = clamp((gray - 162) / 62); break
      case 'sky':
      case 'skyfade':
        if (y < 0.342) mask = y < 0.18 ? 1 : clamp((gray - 77) / 58)
        if (mode === 'skyfade') mask *= clamp((0.388 - y) / 0.335)
        break
      case 'ground': mask = clamp((y - 0.511 + (x - 0.45) * 0.12) / 0.32); break
    }
    const alpha = mask * 0.65
    data[i] = value * (1 - alpha) + 255 * alpha
    data[i + 1] = data[i + 2] = value * (1 - alpha)
  }
  context.putImageData(pixels, 0, 0)
}

for (const lesson of document.querySelectorAll('.lesson')) {
  const figure = lesson.querySelector('.study-photo')
  const image = figure.querySelector('img')
  const canvas = figure.querySelector('canvas')
  const caption = figure.querySelector('figcaption')
  const curve = lesson.querySelector('.point-curve')
  if (curve) drawCurve(curve, 'original')
  const original = image.src
  const paragraphs = lesson.querySelectorAll('.study-text p')
  const buttons = lesson.querySelectorAll('[data-view]')
  buttons.forEach((button, index) => {
    button.addEventListener('click', async () => {
      const mode = button.dataset.view
      paragraphs.forEach((paragraph, i) => { paragraph.hidden = i !== index })
      figure.dataset.mode = mode
      if (curve) drawCurve(curve, mode)
      const photo = mode.startsWith('photo-')
      const url = photo ? new URL('img/' + mode.slice(6) + '.webp', document.baseURI).href : original
      if (image.src !== url) image.src = url
      const illustration = !photo && mode !== 'original'
      if (illustration) {
        await image.decode().catch(() => {})
        if (!image.naturalWidth || figure.dataset.mode !== mode || button.getAttribute('aria-pressed') !== 'true') return
        illustrate(figure, image, mode)
      }
      image.hidden = illustration
      canvas.hidden = !illustration
      caption.textContent = illustration ? 'Illustration · ' + button.textContent : image.alt
    })
  })
}
