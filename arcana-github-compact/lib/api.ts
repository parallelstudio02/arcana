import { env } from "cloudflare:workers";
import { getJournalUser, sameOrigin } from "@/lib/auth";
export const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
export async function authorize(request: Request) {
  const user = await getJournalUser(request);
  if (!user)
    return {
      error: json({ error: "Sign in to save and sync your journal." }, 401),
    } as const;
  if (!["GET", "HEAD"].includes(request.method)) {
    if (!sameOrigin(request))
      return {
        error: json({ error: "This request came from a different site." }, 403),
      } as const;
  }
  if (!env.DB || !env.BUCKET)
    return {
      error: json(
        {
          error:
            "Journal storage is not available yet. Please try again shortly.",
        },
        503,
      ),
    } as const;
  return { user, db: env.DB, bucket: env.BUCKET } as const;
}
export const validId = (value: string) =>
  /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(value);
