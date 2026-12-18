// Next llama a register() una sola vez al arrancar el servidor.
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { prepararBase } = await import("./db/preparar");
    await prepararBase();
  }
}
