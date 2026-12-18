import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { esAdmin } from "@/lib/auth";
import { FormLogin } from "./FormLogin";

export const metadata: Metadata = { title: "Entrar al admin" };

export default async function Login() {
  if (await esAdmin()) redirect("/admin");
  return <FormLogin />;
}
