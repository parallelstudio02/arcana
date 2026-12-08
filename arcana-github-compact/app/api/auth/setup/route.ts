import { env } from "cloudflare:workers";
import { json } from "@/lib/api";
import {
  sameOrigin,
  rateLimit,
  equalSecret,
  hashCode,
  isConfigured,
  newSession,
  sessionCookie,
} from "@/lib/auth";
import { setupSchema } from "@/lib/auth-input";
export async function POST(request: Request) {
  if (!sameOrigin(request))
    return json({ error: "Open setup on this website." }, 403);
  if (!env.DB || !env.AUTH_SETUP_KEY)
    return json({ error: "Account setup is not ready yet." }, 503);
  if (await isConfigured())
    return json(
      { error: "The two accounts have already been created. Please sign in." },
      409,
    );
  if (!(await rateLimit(request, "setup", 10)))
    return json(
      { error: "Too many setup attempts. Please try again in 15 minutes." },
      429,
    );
  const raw = await request.text();
  if (raw.length > 10000)
    return json({ error: "Check your account details." }, 400);
  let input;
  try {
    input = setupSchema.safeParse(JSON.parse(raw));
  } catch {
    return json({ error: "Check your account details." }, 400);
  }
  if (!input.success)
    return json(
      {
        error:
          "Use two different usernames and access codes of at least 12 characters.",
      },
      400,
    );
  const expires = Number(env.AUTH_SETUP_EXPIRES_AT || 0);
  if (
    !equalSecret(input.data.setupKey, env.AUTH_SETUP_KEY) ||
    !Number.isFinite(expires) ||
    Date.now() > expires
  )
    return json(
      {
        error:
          "This setup link is invalid or has expired. Ask for a new setup link.",
      },
      403,
    );
  // This Site was owner-only before custom sign-in. Preserve its existing
  // namespace for account one, including private R2 photo keys.
  const prior = await env.DB.prepare(
    "SELECT user_id FROM readings UNION SELECT user_id FROM card_notes LIMIT 2",
  ).all<{ user_id: string }>();
  if (prior.results.length > 1)
    return json(
      {
        error:
          "Existing journals need to be linked before account setup. Please contact the site owner.",
      },
      409,
    );
  const ids = [
    prior.results[0]?.user_id || crypto.randomUUID(),
    crypto.randomUUID(),
  ];
  const hashes = await Promise.all(
    input.data.users.map((user) => hashCode(user.code)),
  );
  const now = Date.now();
  try {
    await env.DB.batch([
      env.DB.prepare(
        "INSERT INTO auth_setup(id,created_at) VALUES('complete',?)",
      ).bind(now),
      ...input.data.users.map((user, i) =>
        env
          .DB!.prepare(
            "INSERT INTO journal_users(id,username,salt,code_hash,created_at) VALUES(?,?,?,?,?)",
          )
          .bind(ids[i], user.username, hashes[i].salt, hashes[i].codeHash, now),
      ),
    ]);
  } catch {
    if (await isConfigured())
      return json(
        { error: "The accounts have already been created. Please sign in." },
        409,
      );
    throw new Error("Account setup could not be completed");
  }
  const token = await newSession(ids[0]);
  return Response.json(
    { created: true, username: input.data.users[0].username },
    {
      headers: {
        "Set-Cookie": sessionCookie(token),
        "Cache-Control": "no-store",
      },
    },
  );
}
