"use client";

import { startTransition, useActionState } from "react";
import { iniciarSesion } from "../acciones";

export function FormLogin() {
  const [estado, accion, enviando] = useActionState(iniciarSesion, {});
  return (
    <form
      className="login"
      onSubmit={(e) => {
        e.preventDefault();
        const datos = new FormData(e.currentTarget);
        startTransition(() => accion(datos));
      }}
    >
      <h1>Administración</h1>
      {estado.error ? (
        <p className="error" role="alert">
          {estado.error}
        </p>
      ) : null}
      <div className="campo">
        <label htmlFor="usuario">Usuario</label>
        <input id="usuario" name="usuario" autoComplete="username" required />
      </div>
      <div className="campo">
        <label htmlFor="clave">Contraseña</label>
        <input id="clave" name="clave" type="password" autoComplete="current-password" required />
      </div>
      <button className="boton" type="submit" disabled={enviando}>
        {enviando ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
