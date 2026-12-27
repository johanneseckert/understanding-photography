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
for (const button of document.querySelectorAll('[data-brush]')) {
  button.addEventListener('click', () => {
    button.closest('section').querySelector('.brush-study').dataset.mode = button.dataset.brush
  })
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
