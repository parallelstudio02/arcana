import { env } from "cloudflare:workers";
import { json } from "@/lib/api";
import { readToken, tokenHash, sessionCookie, sameOrigin } from "@/lib/auth";
export async function POST(request: Request) {
  if (!sameOrigin(request))
    return json({ error: "Please sign out from this website." }, 403);
  const token = readToken(request.headers.get("cookie"));
  if (token && env.DB)
    await env.DB.prepare("DELETE FROM journal_sessions WHERE token_hash=?")
      .bind(tokenHash(token))
      .run();
  return Response.json(
    { signedOut: true },
    {
      headers: {
        "Set-Cookie": sessionCookie("", 0),
        "Cache-Control": "no-store",
      },
    },
  );
}
