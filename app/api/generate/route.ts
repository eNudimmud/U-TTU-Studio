import { handle } from "./handler.ts";

export const runtime = "nodejs";

function route(request: Request) {
  return handle(request, process.env.VERCEL ? undefined : process.env.BFL_API_KEY?.trim());
}

export { route as GET, route as POST };
