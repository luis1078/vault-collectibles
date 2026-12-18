// Ilustraciones de demostración: una figura estilizada sobre un pedestal, dibujada en SVG a partir
// del slug (siempre la misma para el mismo producto). Así la tienda no usa fotos ni logos oficiales.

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

type Paleta = { fondo1: string; fondo2: string; cuerpo1: string; cuerpo2: string; brillo: string; acento: string };

function paleta(r: () => number): Paleta {
  const tono = Math.floor(r() * 360);
  const acento = (tono + 150 + Math.floor(r() * 60)) % 360;
  return {
    fondo1: `hsl(${tono} 35% 16%)`,
    fondo2: `hsl(${tono} 40% 5%)`,
    cuerpo1: `hsl(${tono} 25% 46%)`,
    cuerpo2: `hsl(${tono} 30% 14%)`,
    brillo: `hsl(${tono} 70% 78%)`,
    acento: `hsl(${acento} 85% 60%)`,
  };
}

// Tres siluetas: guerrero con capa, mecha y criatura alada. Coordenadas en un lienzo de 800 x 1000.
const SILUETAS = {
  guerrero: `
    <path d="M330 300 C250 420 230 640 250 790 L550 790 C570 640 550 420 470 300 Z" fill="url(#capa)" opacity=".9"/>
    <path d="M360 560 L340 790 L392 790 L400 610 L408 790 L460 790 L440 560 Z" fill="url(#cuerpo)"/>
    <path d="M345 330 C345 300 455 300 455 330 L470 560 L330 560 Z" fill="url(#cuerpo)"/>
    <path d="M345 335 L290 470 L310 480 L362 380 Z M455 335 L520 450 L500 462 L440 380 Z" fill="url(#cuerpo)"/>
    <ellipse cx="400" cy="262" rx="42" ry="50" fill="url(#cuerpo)"/>
    <path d="M512 455 L640 150 L650 156 L526 462 Z" fill="url(#hoja)"/>
    <rect x="496" y="446" width="44" height="10" rx="4" transform="rotate(-22 518 451)" fill="var(--acento)"/>`,
  mecha: `
    <path d="M335 600 L315 790 L385 790 L395 640 Z M465 600 L485 790 L415 790 L405 640 Z" fill="url(#cuerpo)"/>
    <path d="M330 340 L470 340 L490 470 L455 610 L345 610 L310 470 Z" fill="url(#cuerpo)"/>
    <path d="M250 330 L335 320 L345 400 L270 430 Z M550 330 L465 320 L455 400 L530 430 Z" fill="url(#cuerpo)"/>
    <path d="M262 432 L240 600 L280 606 L300 440 Z M538 432 L560 600 L520 606 L500 440 Z" fill="url(#cuerpo)"/>
    <path d="M360 230 L440 230 L452 320 L348 320 Z" fill="url(#cuerpo)"/>
    <rect x="368" y="262" width="64" height="12" rx="6" fill="var(--acento)" filter="url(#resplandor)"/>
    <circle cx="400" cy="440" r="22" fill="var(--acento)" filter="url(#resplandor)" opacity=".9"/>`,
  criatura: `
    <path d="M400 380 C300 250 160 230 90 300 C170 310 210 360 240 430 C280 420 330 430 360 460 Z" fill="url(#capa)" opacity=".85"/>
    <path d="M400 380 C500 250 640 230 710 300 C630 310 590 360 560 430 C520 420 470 430 440 460 Z" fill="url(#capa)" opacity=".85"/>
    <path d="M300 790 C280 660 310 520 400 460 C490 520 520 660 500 790 Z" fill="url(#cuerpo)"/>
    <path d="M370 470 C360 400 370 330 400 300 C430 330 440 400 430 470 Z" fill="url(#cuerpo)"/>
    <path d="M360 300 C350 240 380 205 400 200 C420 205 450 240 440 300 Z" fill="url(#cuerpo)"/>
    <path d="M372 220 L340 150 L388 210 Z M428 220 L460 150 L412 210 Z" fill="url(#hoja)"/>
    <circle cx="386" cy="250" r="6" fill="var(--acento)" filter="url(#resplandor)"/>
    <circle cx="414" cy="250" r="6" fill="var(--acento)" filter="url(#resplandor)"/>
    <path d="M500 760 C600 760 650 700 640 640" stroke="url(#cuerpo)" stroke-width="26" fill="none" stroke-linecap="round"/>`,
} as const;

/**
 * vista 1 = frente, 2 = lateral (espejada y con otra luz), 3 = detalle (acercamiento al torso).
 */
export function dibujarFigura(slug: string, vista: 1 | 2 | 3): string {
  const r = semilla(slug);
  const c = paleta(r);
  const tipos = Object.keys(SILUETAS) as (keyof typeof SILUETAS)[];
  const tipo = tipos[Math.floor(r() * tipos.length)];
  const viewBox = vista === 3 ? "220 150 360 450" : "0 0 800 1000";
  const espejo = vista === 2 ? 'transform="translate(800 0) scale(-1 1)"' : "";
  const luzX = vista === 2 ? "70%" : "35%";
  const particulas = Array.from({ length: 26 }, () => {
    const x = Math.round(r() * 800);
    const y = Math.round(r() * 760);
    const rad = (r() * 2.2 + 0.6).toFixed(1);
    return `<circle cx="${x}" cy="${y}" r="${rad}" fill="${c.brillo}" opacity="${(r() * 0.5 + 0.1).toFixed(2)}"/>`;
  }).join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" role="img">
  <defs>
    <radialGradient id="fondo" cx="${luzX}" cy="30%" r="85%">
      <stop offset="0" stop-color="${c.fondo1}"/><stop offset="1" stop-color="${c.fondo2}"/>
    </radialGradient>
    <linearGradient id="foco" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${c.brillo}" stop-opacity=".22"/><stop offset="1" stop-color="${c.brillo}" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="cuerpo" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${c.brillo}"/><stop offset=".25" stop-color="${c.cuerpo1}"/><stop offset="1" stop-color="${c.cuerpo2}"/>
    </linearGradient>
    <linearGradient id="capa" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${c.acento}" stop-opacity=".85"/><stop offset="1" stop-color="${c.cuerpo2}"/>
    </linearGradient>
    <linearGradient id="hoja" x1="0" y1="1" x2="1" y2="0">
      <stop offset="0" stop-color="${c.cuerpo1}"/><stop offset="1" stop-color="#fff"/>
    </linearGradient>
    <linearGradient id="pedestal" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#2a2620"/><stop offset="1" stop-color="#0d0c0a"/>
    </linearGradient>
    <filter id="resplandor" x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>
  <rect width="800" height="1000" fill="url(#fondo)"/>
  <polygon points="300,0 500,0 700,860 100,860" fill="url(#foco)"/>
  ${particulas}
  <ellipse cx="400" cy="880" rx="300" ry="40" fill="#000" opacity=".5"/>
  <path d="M150 800 L650 800 L620 900 L180 900 Z" fill="url(#pedestal)"/>
  <ellipse cx="400" cy="800" rx="250" ry="34" fill="#1d1a16" stroke="#c9a45c" stroke-width="3"/>
  <rect x="330" y="852" width="140" height="22" rx="3" fill="#c9a45c" opacity=".85"/>
  <g ${espejo}>${SILUETAS[tipo].replaceAll("var(--acento)", c.acento)}</g>
  <text x="790" y="988" text-anchor="end" font-family="sans-serif" font-size="18" fill="#fff" opacity=".35">VAULT · ILUSTRACIÓN DEMO</text>
</svg>`;
}
