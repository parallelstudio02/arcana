import { env } from "cloudflare:workers";
import { json } from "@/lib/api";
import {
  sameOrigin,
  rateLimit,
  usernameLimit,
  verifyCode,
  newSession,
  sessionCookie,
  clearUsernameLimit,
} from "@/lib/auth";
import { loginSchema } from "@/lib/auth-input";
export async function POST(request: Request) {
  if (!sameOrigin(request))
    return json({ error: "Please sign in from this website." }, 403);
  if (!env.DB)
    return json({ error: "Sign-in is temporarily unavailable." }, 503);
  if (!(await rateLimit(request, "login", 30)))
    return json(
      { error: "Too many sign-in attempts. Please try again in 15 minutes." },
      429,
    );
  const text = await request.text();
  if (text.length > 4096)
    return json({ error: "Check your username and access code." }, 400);
  let input;
  try {
    input = loginSchema.safeParse(JSON.parse(text));
  } catch {
    return json({ error: "Check your username and access code." }, 400);
  }
  if (!input.success)
    return json({ error: "Check your username and access code." }, 400);
  const { username, code } = input.data;
  if (!(await usernameLimit(username, 10)))
    return json(
      { error: "Too many sign-in attempts. Please try again in 15 minutes." },
      429,
    );
  const row = await env.DB.prepare(
    "SELECT id,salt,code_hash FROM journal_users WHERE username=?",
  )
    .bind(username)
    .first<{ id: string; salt: string; code_hash: string }>();
  const valid = await verifyCode(
    code,
    row?.salt || "unregistered-account-dummy-salt",
    row?.code_hash || "0".repeat(128),
  );
  if (!row || !valid)
    return json({ error: "The username or access code isn’t correct." }, 401);
  await clearUsernameLimit(username);
  const token = await newSession(row.id);
  return Response.json(
    { username },
    {
      headers: {
        "Set-Cookie": sessionCookie(token),
        "Cache-Control": "no-store",
      },
    },
  );
}
