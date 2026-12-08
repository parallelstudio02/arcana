import { authorize, json } from "@/lib/api";
export async function POST(request: Request) {
  const auth = await authorize(request);
  if (auth.error) return auth.error;
  if (Number(request.headers.get("content-length")) > 8500000)
    return json({ error: "Choose a photo smaller than 8 MB." }, 413);
  const form = await request.formData();
  const file = form.get("photo");
  if (!(file instanceof File) || file.size > 8000000)
    return json({ error: "Choose a photo smaller than 8 MB." }, 400);
  const bytes = await file.arrayBuffer();
  const b = new Uint8Array(bytes);
  const type =
    b[0] === 255 && b[1] === 216 && b[2] === 255
      ? "image/jpeg"
      : b[0] === 137 && b[1] === 80 && b[2] === 78 && b[3] === 71
        ? "image/png"
        : b[0] === 82 &&
            b[1] === 73 &&
            b[2] === 70 &&
            b[3] === 70 &&
            b[8] === 87 &&
            b[9] === 69 &&
            b[10] === 66 &&
            b[11] === 80
          ? "image/webp"
          : null;
  if (!type)
    return json({ error: "Please use a JPEG, PNG, or WebP image." }, 400);
  const id = crypto.randomUUID();
  await auth.bucket.put(`${auth.user.userId}/${id}`, bytes, {
    httpMetadata: { contentType: type },
  });
  return json({ id }, 201);
}
