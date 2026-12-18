// Pasarela de pago, SOLO en modo prueba.
// - Sin llaves: "simulada". El cliente elige "aprobar" o "rechazar"; no se piden datos de tarjeta.
// - Con CULQI_PUBLICA y CULQI_SECRETA de integración (pk_test_ / sk_test_): Culqi Checkout v4 crea un token
//   de tarjeta en el navegador y el servidor hace el cargo. Las llaves "live" se rechazan a propósito.

export type ModoPasarela = "simulada" | "culqi";

export function modoPasarela(): ModoPasarela {
  const pub = process.env.CULQI_PUBLICA ?? "";
  const sec = process.env.CULQI_SECRETA ?? "";
  if (!pub && !sec) return "simulada";
  if (!pub.startsWith("pk_test_") || !sec.startsWith("sk_test_")) {
    console.warn("[pasarela] las llaves de Culqi no son de prueba (pk_test_/sk_test_): uso la pasarela simulada");
    return "simulada";
  }
  return "culqi";
}

export function llavePublicaCulqi(): string | null {
  return modoPasarela() === "culqi" ? process.env.CULQI_PUBLICA! : null;
}

export type Resultado = { aprobado: boolean; referencia: string | null; detalle: string };

/** Cobra con Culqi (modo integración). source_id = token que devolvió Culqi Checkout en el navegador. */
export async function cobrarCulqi(o: { token: string; montoCentimos: number; correo: string; descripcion: string; pedido: string }): Promise<Resultado> {
  try {
    const r = await fetch("https://api.culqi.com/v2/charges", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.CULQI_SECRETA}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        amount: o.montoCentimos,
        currency_code: "PEN",
        email: o.correo,
        source_id: o.token,
        description: o.descripcion.slice(0, 80),
        metadata: { pedido: o.pedido },
      }),
      signal: AbortSignal.timeout(30_000),
    });
    const d = (await r.json().catch(() => ({}))) as {
      object?: string;
      id?: string;
      user_message?: string;
      merchant_message?: string;
      outcome?: { user_message?: string };
    };
    if (r.ok && d.object === "charge" && d.id) {
      return { aprobado: true, referencia: d.id, detalle: d.outcome?.user_message ?? "Cargo aprobado" };
    }
    console.warn(`[pasarela] Culqi respondió ${r.status}: ${d.merchant_message ?? JSON.stringify(d).slice(0, 200)}`);
    return { aprobado: false, referencia: null, detalle: d.user_message ?? "La tarjeta fue rechazada." };
  } catch (e) {
    console.warn(`[pasarela] Culqi no respondió: ${(e as Error).message}`);
    return { aprobado: false, referencia: null, detalle: "No pudimos comunicarnos con la pasarela. Intenta de nuevo." };
  }
}
