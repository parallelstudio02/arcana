import { authorize, json, validId } from "@/lib/api";
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await authorize(request);
  if (auth.error) return auth.error;
  const { id } = await params;
  if (!validId(id)) return json({ error: "Invalid photo." }, 400);
  const photo = await auth.bucket.get(`${auth.user.userId}/${id}`);
  if (!photo) return json({ error: "Photo not found." }, 404);
  return new Response(photo.body, {
    headers: {
      "Content-Type": photo.httpMetadata?.contentType || "image/jpeg",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
