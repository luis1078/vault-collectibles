"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { pagarConCulqi, pagarSimulado } from "@/app/pedido/acciones";
import { soles } from "@/lib/precios";

type Props = {
  codigo: string;
  token: string;
  monto: number;
  concepto: string;
  modo: "simulada" | "culqi";
  llavePublica: string | null;
};

// Culqi Checkout v4: script global "Culqi" y una función global "culqi" que llama al terminar.
type CulqiGlobal = {
  publicKey: string;
  settings: (o: object) => void;
  options: (o: object) => void;
  open: () => void;
  close: () => void;
  token?: { id: string };
  error?: { user_message?: string };
};
declare global {
  interface Window {
    Culqi?: CulqiGlobal;
    culqi?: () => void;
  }
}

function cargarCulqi(): Promise<CulqiGlobal> {
  if (window.Culqi) return Promise.resolve(window.Culqi);
  return new Promise((ok, mal) => {
    const s = document.createElement("script");
    s.src = "https://checkout.culqi.com/js/v4";
    s.onload = () => (window.Culqi ? ok(window.Culqi) : mal(new Error("Culqi no cargó")));
    s.onerror = () => mal(new Error("Culqi no cargó"));
    document.head.appendChild(s);
  });
}

export function Pago({ codigo, token, monto, concepto, modo, llavePublica }: Props) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pendiente, empezar] = useTransition();

  // también tras un rechazo: así aparece el intento en la lista de pagos
  const terminar = (r: { error?: string }) => {
    setError(r.error ?? "");
    router.refresh();
  };

  async function abrirCulqi() {
    setError("");
    try {
      const C = await cargarCulqi();
      C.publicKey = llavePublica!;
      C.settings({ title: "Vault Collectibles", currency: "PEN", amount: monto, description: `${concepto} · ${codigo}` });
      C.options({ lang: "auto", installments: false, paymentMethods: { tarjeta: true, yape: false, bancaMovil: false, agente: false, billetera: false, cuotealo: false } });
      window.culqi = () => {
        if (C.token) {
          const t = C.token.id;
          C.close();
          empezar(async () => terminar(await pagarConCulqi(codigo, token, t)));
        } else if (C.error) setError(C.error.user_message ?? "La pasarela rechazó la tarjeta.");
      };
      C.open();
    } catch {
      setError("No se pudo abrir la pasarela de Culqi. Recarga la página e intenta de nuevo.");
    }
  }

  return (
    <section className="pago" aria-labelledby="t-pago">
      <div className="pago-cabeza">
        <span id="t-pago">{concepto}</span>
        <strong>{soles(monto)}</strong>
      </div>
      {error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : null}
      {modo === "culqi" ? (
        <>
          <button className="boton acento" type="button" onClick={abrirCulqi} disabled={pendiente}>
            {pendiente ? "Procesando…" : `Pagar ${soles(monto)} con tarjeta`}
          </button>
          <p className="pago-nota">
            <strong>Modo prueba de Culqi:</strong> no se cobra nada. Usa la tarjeta de prueba 4111 1111 1111 1111, cualquier
            fecha futura y CVV 123. No escribas una tarjeta real.
          </p>
        </>
      ) : (
        <>
          <div className="pago-botones">
            <button className="boton acento" type="button" disabled={pendiente} onClick={() => empezar(async () => terminar(await pagarSimulado(codigo, token, true)))}>
              {pendiente ? "Procesando…" : "Simular pago aprobado"}
            </button>
            <button className="boton secundario" type="button" disabled={pendiente} onClick={() => empezar(async () => terminar(await pagarSimulado(codigo, token, false)))}>
              Simular rechazo
            </button>
          </div>
          <p className="pago-nota">
            <strong>Pasarela simulada:</strong> esta tienda es una demo y no pide ni guarda datos de tarjeta. Elige qué
            respuesta quieres ver.
          </p>
        </>
      )}
    </section>
  );
}
