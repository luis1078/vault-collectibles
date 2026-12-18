// Sin dependencias: lo usan tanto el servidor (esquema de la base) como los componentes del navegador.
export const ESTADOS = ["en_stock", "preventa", "agotado", "borrador"] as const;
export const ESCALAS = ["1/4", "1/6", "1/7", "1/10", "sin_escala"] as const;
export type Estado = (typeof ESTADOS)[number];
export type Escala = (typeof ESCALAS)[number];
