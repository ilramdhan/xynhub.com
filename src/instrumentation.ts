// Validates the environment when the server starts instead of on the first request.
export async function register() {
  await import("./config/env");
}
