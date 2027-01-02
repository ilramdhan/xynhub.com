import "server-only";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { env } from "@/config/env";

/** Checked per request, one image can run in any environment. */
export async function guard() {
  await connection();
  if (!["local", "test", "preview"].includes(env.APP_ENV)) notFound();
}
