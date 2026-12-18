// Imágenes de demostración: "foto de estudio" de un prototipo sin pintar (resina gris mate sobre fondo
// claro), dibujada en SVG a partir del slug, así que siempre sale igual para el mismo producto.
// Las tiendas reales enseñan así los prototipos en preventa; aquí además evita usar fotos o logos oficiales.

function semilla(texto: string): () => number {
  let h = 2166136261;
  for (const c of texto) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

// Siluetas en un lienzo de 800 x 1000, apoyadas en y = 760 (la parte de arriba de la base).
const FIGURAS = {
  guerrero: `
    <path d="M338 318 C268 430 246 620 262 760 L538 760 C552 620 532 430 462 318 Z" fill="url(#resinaOscura)"/>
    <path d="M362 560 L346 760 L394 760 L400 612 L406 760 L454 760 L438 560 Z" fill="url(#resina)"/>
    <path d="M348 340 C348 312 452 312 452 340 L466 566 L334 566 Z" fill="url(#resina)"/>
    <path d="M350 346 L298 470 L316 480 L366 388 Z M450 346 L512 452 L494 462 L436 388 Z" fill="url(#resina)"/>
    <ellipse cx="400" cy="276" rx="40" ry="48" fill="url(#resina)"/>
    <path d="M504 458 L622 168 L632 173 L518 465 Z" fill="url(#resinaClara)"/>`,
  mecha: `
    <path d="M336 600 L318 760 L386 760 L396 640 Z M464 600 L482 760 L414 760 L404 640 Z" fill="url(#resina)"/>
    <path d="M332 344 L468 344 L488 470 L454 608 L346 608 L312 470 Z" fill="url(#resina)"/>
    <path d="M256 336 L338 326 L348 404 L276 432 Z M544 336 L462 326 L452 404 L524 432 Z" fill="url(#resinaOscura)"/>
    <path d="M266 434 L246 596 L284 602 L302 442 Z M534 434 L554 596 L516 602 L498 442 Z" fill="url(#resina)"/>
    <path d="M362 238 L438 238 L450 326 L350 326 Z" fill="url(#resina)"/>
    <rect x="370" y="270" width="60" height="10" rx="3" fill="#55524d"/>
    <circle cx="400" cy="444" r="18" fill="#5d5a55"/>`,
  criatura: `
    <path d="M400 392 C302 262 168 244 100 312 C176 322 214 370 242 440 C282 430 332 440 362 470 Z" fill="url(#resinaOscura)"/>
    <path d="M400 392 C498 262 632 244 700 312 C624 322 586 370 558 440 C518 430 468 440 438 470 Z" fill="url(#resinaOscura)"/>
    <path d="M302 760 C282 640 312 520 400 466 C488 520 518 640 498 760 Z" fill="url(#resina)"/>
    <path d="M372 476 C362 408 372 340 400 312 C428 340 438 408 428 476 Z" fill="url(#resina)"/>
    <path d="M362 312 C352 254 382 220 400 214 C418 220 448 254 438 312 Z" fill="url(#resina)"/>
    <path d="M374 232 L344 166 L390 224 Z M426 232 L456 166 L410 224 Z" fill="url(#resinaClara)"/>
    <path d="M496 742 C590 742 636 690 628 636" stroke="url(#resina)" stroke-width="24" fill="none" stroke-linecap="round"/>`,
} as const;

// La silueta sale del nombre del producto (un mecha no puede salir como dragón); si no hay pista, al azar.
const PISTAS: [keyof typeof FIGURAS, RegExp][] = [
  ["mecha", /mecha|mk-|titan|armadura|unidad|condor|vicuna|kallpa|robot|oraculo/],
  ["criatura", /dragon|cria|kraken|escamas|oni|bestia|criatura|sirena/],
  ["guerrero", /guardian|caballero|hechicera|kage|kunoichi|runner|detective|navegante|jinete|glitch|shinobi/],
];

function tipoDeFigura(slug: string, r: () => number): keyof typeof FIGURAS {
  for (const [tipo, patron] of PISTAS) if (patron.test(slug)) return tipo;
  const tipos = Object.keys(FIGURAS) as (keyof typeof FIGURAS)[];
  return tipos[Math.floor(r() * tipos.length)];
}

// [tono, saturación, luz]: coral, mostaza, salvia, celeste, lila, turquesa
const FONDOS: [number, number, number][] = [
  [12, 58, 86],
  [42, 62, 83],
  [140, 24, 83],
  [208, 42, 86],
  [262, 28, 87],
  [186, 32, 83],
];

/** Color de fondo del producto (el mismo que usa su ilustración). La tienda lo pone detrás de las fotos
 *  con fondo transparente (PNG/WebP recortados), así fotos e ilustraciones quedan parejas. */
export function fondoProducto(slug: string): string {
  const r = semilla(slug);
  tipoDeFigura(slug, r); // mismo orden de sorteos que dibujarFigura
  const [h, sat, l] = FONDOS[Math.floor(r() * FONDOS.length)];
  return `linear-gradient(hsl(${h} ${sat}% ${l}%), hsl(${h} ${sat - 4}% ${l - 6}%) 72%, hsl(${h} ${sat - 8}% ${l - 11}%))`;
}

/** vista 1 = frente, 2 = del otro lado (espejada, luz contraria), 3 = detalle (más cerca). */
export function dibujarFigura(slug: string, vista: 1 | 2 | 3): string {
  const r = semilla(slug);
  const tipo = tipoDeFigura(slug, r);
  // papel de fondo de estudio en un color pastel por producto (la figura gris resalta encima)
  const [h, sat, l] = FONDOS[Math.floor(r() * FONDOS.length)];
  const base = r() < 0.5 ? "redonda" : "cuadrada";
  const viewBox = vista === 3 ? "210 140 380 475" : "0 0 800 1000";
  const espejo = vista === 2 ? 'transform="translate(800 0) scale(-1 1)"' : "";
  const luz = vista === 2 ? { x1: 1, x2: 0 } : { x1: 0, x2: 1 };

  const pedestal =
    base === "redonda"
      ? `<path d="M210 760 L210 812 C210 846 590 846 590 812 L590 760 Z" fill="url(#base)"/>
         <ellipse cx="400" cy="760" rx="190" ry="30" fill="#2b2a28"/>
         <ellipse cx="400" cy="757" rx="186" ry="27" fill="none" stroke="#4a4844" stroke-width="2"/>`
      : `<path d="M200 760 L600 760 L620 832 L180 832 Z" fill="url(#base)"/>
         <path d="M232 744 L568 744 L600 760 L200 760 Z" fill="#2b2a28"/>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" role="img">
  <defs>
    <linearGradient id="fondo" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="hsl(${h} ${sat}% ${l}%)"/>
      <stop offset=".72" stop-color="hsl(${h} ${sat - 4}% ${l - 6}%)"/>
      <stop offset="1" stop-color="hsl(${h} ${sat - 8}% ${l - 11}%)"/>
    </linearGradient>
    <radialGradient id="vineta" cx="50%" cy="45%" r="75%">
      <stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".12"/>
    </radialGradient>
    <linearGradient id="resina" x1="${luz.x1}" y1="0" x2="${luz.x2}" y2=".3">
      <stop offset="0" stop-color="#b7b4ae"/><stop offset=".45" stop-color="#8f8c87"/><stop offset="1" stop-color="#5e5b57"/>
    </linearGradient>
    <linearGradient id="resinaOscura" x1="${luz.x1}" y1="0" x2="${luz.x2}" y2=".4">
      <stop offset="0" stop-color="#8a8782"/><stop offset="1" stop-color="#4c4a46"/>
    </linearGradient>
    <linearGradient id="resinaClara" x1="0" y1="1" x2="1" y2="0">
      <stop offset="0" stop-color="#8f8c87"/><stop offset="1" stop-color="#d4d1cb"/>
    </linearGradient>
    <linearGradient id="base" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#151413"/><stop offset=".3" stop-color="#2e2d2a"/><stop offset="1" stop-color="#0e0e0d"/>
    </linearGradient>
    <filter id="sombra" x="-20%" y="-200%" width="140%" height="500%"><feGaussianBlur stdDeviation="14"/></filter>
    <filter id="grano">
      <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="${Math.floor(r() * 99)}"/>
      <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .07 0"/>
    </filter>
  </defs>
  <rect width="800" height="1000" fill="url(#fondo)"/>
  <ellipse cx="400" cy="842" rx="250" ry="22" fill="#000" opacity=".28" filter="url(#sombra)"/>
  ${pedestal}
  <rect x="356" y="790" width="88" height="14" rx="1" fill="#8d8a84" opacity=".8"/>
  <g ${espejo}>${FIGURAS[tipo]}</g>
  <rect width="800" height="1000" fill="url(#vineta)"/>
  <rect width="800" height="1000" filter="url(#grano)"/>
  <text x="24" y="980" font-family="Arial, sans-serif" font-size="15" letter-spacing="2" fill="#000" opacity=".35">PROTOTIPO · IMAGEN REFERENCIAL</text>
</svg>`;
}
