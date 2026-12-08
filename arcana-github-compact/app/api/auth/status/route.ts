import { json } from "@/lib/api";
import { getJournalUser, isConfigured } from "@/lib/auth";
export async function GET(request: Request) {
  const user = await getJournalUser(request);
  return json({
    configured: await isConfigured(),
    user: user ? { username: user.username } : null,
  });
}
