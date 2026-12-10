import { readFile, realpath } from "node:fs/promises";
import path from "node:path";
import { draftDirectory } from "@/lib/draft-directory";

const media = {
  webp: "image/webp",
  png: "image/png",
  pdf: "application/pdf",
  txt: "text/plain",
  csv: "text/csv",
  json: "application/json",
  zip: "application/zip",
} as const;

export async function GET(
  _: Request,
  { params }: { params: Promise<{ slug: string; file: string }> }
) {
  const missing = () => new Response(null, { status: 404 });
  if (process.env.NODE_ENV !== "development") return missing();
  const { slug, file } = await params;
  const extension = /^[a-f\d]{16}\.([a-z]+)$/.exec(file)?.[1];
  if (
    !/^[a-z\d][a-z\d-]{0,127}$/.test(slug) ||
    !extension ||
    !Object.hasOwn(media, extension)
  )
    return missing();
  const folder = path.join(draftDirectory(), "assets");
  const filename = path.join(folder, slug, file);
  try {
    const root = await realpath(folder);
    const canonical = await realpath(filename);
    if (canonical !== path.join(root, slug, file)) return missing();
    const type = media[extension as keyof typeof media];
    return new Response(Uint8Array.from(await readFile(canonical)), {
      headers: {
        "Content-Type": type,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "X-Robots-Tag": "noindex, nofollow",
        ...(type.startsWith("image/")
          ? {}
          : { "Content-Disposition": 'attachment; filename="' + file + '"' }),
      },
    });
  } catch {
    return missing();
  }
}
