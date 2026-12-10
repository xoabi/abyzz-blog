import { getNoteIndex } from "@/lib/note-index";

export const dynamic = "force-static";

export async function GET() {
  return Response.json(await getNoteIndex(), {
    headers: { "X-Robots-Tag": "noindex" },
  });
}
