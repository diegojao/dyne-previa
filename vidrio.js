// La barra de vidrio líquido, con el mismo lente que la de Dyne POS: su orilla dobla lo que pasa por debajo y separa
// un poco los colores. Eso solo lo hace Chromium; Safari y Firefox se quedan con el vidrio de base.css, sin el lente.
// Lo usan la portada y las páginas de servicio.
const barra = document.querySelector('.barra')

// Mapa del lente para una barra de 56 px de alto: rojo = x, verde = y, 128 = quieto; solo se mueven los 15 px de la orilla.
// Va ya dibujado (punta, medio que se estira, punta) porque hacerlo con un canvas bloqueaba la carga más de un segundo.
const MAPA = [
  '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',
]
const PUNTA = 28, DOBLEZ = 46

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
