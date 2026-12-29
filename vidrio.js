// La barra de vidrio líquido, con el mismo lente que la de Dyne POS: su orilla dobla lo que pasa por debajo y separa
// un poco los colores. Eso solo lo hace Chromium; Safari y Firefox se quedan con el vidrio de base.css, sin el lente.
// Lo usan la portada y las páginas de servicio.
const barra = document.querySelector('.barra')

// Mapa del lente para una barra de 44 px de alto: rojo = x, verde = y, 128 = quieto; solo se mueven los 14 px de la orilla.
// Va ya dibujado (punta, medio que se estira, punta) porque hacerlo con un canvas bloqueaba la carga más de un segundo.
const MAPA = [
  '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',
]
const PUNTA = 22, DOBLEZ = 44

if (navigator.userAgentData?.brands.some((b) => b.brand === 'Chromium') && !matchMedia('(prefers-reduced-transparency: reduce)').matches) {
  const canal = (k, n) => `<feDisplacementMap in="SourceGraphic" in2="m" scale="${DOBLEZ * n}" xChannelSelector="R" yChannelSelector="G" result="d${k}"/><feColorMatrix in="d${k}" values="${[0, 1, 2, 3].map((f) => [0, 1, 2, 3, 4].map((c) => +(f === c && (f === k || f === 3))).join(' ')).join(' ')}" result="c${k}"/>`
  const trozo = (b, i) => `<feImage href="data:image/png;base64,${b}" x="${i * PUNTA}" y="0" width="${PUNTA}" height="${PUNTA * 2}" preserveAspectRatio="none" result="t${i}"/>`
  document.body.insertAdjacentHTML('beforeend', `<svg class="dibujos" aria-hidden="true"><filter id="lente" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">${MAPA.map(trozo).join('')}<feMerge result="m"><feMergeNode in="t0"/><feMergeNode in="t1"/><feMergeNode in="t2"/></feMerge>${canal(0, 1)}${canal(1, 0.92)}${canal(2, 0.84)}<feBlend in="c0" in2="c1" mode="screen" result="c"/><feBlend in="c" in2="c2" mode="screen"/></filter></svg>`)
  const [, medio, punta] = document.querySelectorAll('#lente feImage')
  // La barra cambia de ancho cuando aparece el logotipo: solo se mueven el medio y la punta derecha.
  new ResizeObserver(() => {
    const w = barra.offsetWidth
    medio.setAttribute('width', w - 2 * PUNTA)
    punta.setAttribute('x', w - PUNTA)
    barra.classList.add('lente')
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
