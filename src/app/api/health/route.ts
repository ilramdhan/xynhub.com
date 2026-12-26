// Without this the answer could be fixed at build time and say nothing about the process.
export const dynamic = "force-dynamic";

/** Does not check the backend: a dead backend must not restart the website's container. */
export const GET = () =>
  Response.json({ status: "ok" }, { headers: { "Cache-Control": "no-store" } });
