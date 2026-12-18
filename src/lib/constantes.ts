// Sin dependencias: lo usan tanto el servidor (esquema de la base) como los componentes del navegador.
export const ESTADOS = ["en_stock", "preventa", "agotado", "borrador"] as const;
export const ESCALAS = ["1/4", "1/6", "1/7", "1/10", "sin_escala"] as const;
export type Estado = (typeof ESTADOS)[number];
export type Escala = (typeof ESCALAS)[number];

// Pedidos (Fase 2). Compra en stock: pendiente_pago → pagado → enviado → entregado.
// Preventa: pendiente_pago → adelanto_pagado → en_produccion → saldo_pendiente → pagado → enviado → entregado.
export const ESTADOS_PEDIDO = [
  "pendiente_pago",
  "adelanto_pagado",
  "en_produccion",
  "saldo_pendiente",
  "pagado",
  "enviado",
  "entregado",
  "cancelado",
] as const;
export type EstadoPedido = (typeof ESTADOS_PEDIDO)[number];
export const TIPOS_PEDIDO = ["compra", "reserva"] as const;
export type TipoPedido = (typeof TIPOS_PEDIDO)[number];
export const CONCEPTOS_PAGO = ["total", "adelanto", "saldo"] as const;
export type ConceptoPago = (typeof CONCEPTOS_PAGO)[number];
