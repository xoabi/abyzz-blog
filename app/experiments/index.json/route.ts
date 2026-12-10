import { getExperimentIndex } from "@/lib/experiment-index";

export const dynamic = "force-static";

export async function GET() {
  return Response.json(await getExperimentIndex(), {
    headers: { "X-Robots-Tag": "noindex" },
  });
}
