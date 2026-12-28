// La barra de vidrio líquido, con el mismo lente que la de Dyne POS: su orilla dobla lo que pasa por debajo y separa
// un poco los colores. Eso solo lo hace Chromium; Safari y Firefox se quedan con el vidrio de base.css, sin el lente.
// Lo usan la portada y las páginas de servicio.
const barra = document.querySelector('.barra')
const CANTO = 15, DOBLEZ = 46

// Mapa de desplazamiento del tamaño de la barra: rojo = x, verde = y, 128 = quieto. Solo se mueve la orilla.
function mapa(w, h) {
  const c = document.createElement('canvas'), r = h / 2
  c.width = w, c.height = h
  const x2d = c.getContext('2d'), img = x2d.createImageData(w, h)
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
    const px = x + 0.5, py = y + 0.5 - r, cx = px - Math.min(Math.max(px, r), w - r), largo = Math.hypot(cx, py) || 1
    const t = Math.min(1, Math.max(0, 1 - (r - largo) / CANTO)) ** 2
    img.data[i] = 128 - (cx / largo) * t * 127
    img.data[i + 1] = 128 - (py / largo) * t * 127
    img.data[i + 2] = 128, img.data[i + 3] = 255
  }
  x2d.putImageData(img, 0, 0)
  return c.toDataURL()
}

if (navigator.userAgentData?.brands.some((b) => b.brand === 'Chromium') && !matchMedia('(prefers-reduced-transparency: reduce)').matches) {
  const canal = (k, n) => `<feDisplacementMap in="SourceGraphic" in2="m" scale="${DOBLEZ * n}" xChannelSelector="R" yChannelSelector="G" result="d${k}"/><feColorMatrix in="d${k}" values="${[0, 1, 2, 3].map((f) => [0, 1, 2, 3, 4].map((c) => +(f === c && (f === k || f === 3))).join(' ')).join(' ')}" result="c${k}"/>`
  document.body.insertAdjacentHTML('beforeend', `<svg class="dibujos" aria-hidden="true"><filter id="lente" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feImage x="0" y="0" preserveAspectRatio="none" result="m"/>${canal(0, 1)}${canal(1, 0.92)}${canal(2, 0.84)}<feBlend in="c0" in2="c1" mode="screen" result="c"/><feBlend in="c" in2="c2" mode="screen"/></filter></svg>`)
  const fe = document.querySelector('#lente feImage')
  let espera = 0
  const ajustar = () => {
    const w = barra.offsetWidth, h = barra.offsetHeight
    fe.setAttribute('width', w), fe.setAttribute('height', h)
    fe.setAttribute('href', mapa(w, h))
    barra.classList.add('lente')
  }
  // La barra cambia de ancho cuando aparece el logotipo: mientras tanto el mapa se estira y al terminar se rehace.
  new ResizeObserver(() => {
    fe.setAttribute('width', barra.offsetWidth)
    clearTimeout(espera)
    espera = setTimeout(ajustar, 90)
  }).observe(barra)
}

// Sobre los bloques azules el texto va en blanco. El de las páginas de servicio termina en una ola clara, que ya no cuenta.
const azules = document.querySelectorAll('.c-cielo, .sv-portada')
let pedido = 0
const mirar = () => {
  pedido = 0
  const b = barra.getBoundingClientRect(), y = b.top + b.height / 2
  barra.classList.toggle('sobre-azul', [...azules].some((a) => { const r = a.getBoundingClientRect(); return r.top < y && r.bottom - (a.matches('.sv-portada') ? a.querySelector('.fondo-ola').clientHeight : 0) > y }))
}
const pedir = () => { pedido ||= requestAnimationFrame(mirar) }
addEventListener('scroll', pedir, { passive: true })
addEventListener('resize', pedir)
mirar()
