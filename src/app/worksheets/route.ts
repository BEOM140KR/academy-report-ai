import { readFile } from "node:fs/promises";
import { join } from "node:path";

// Include the standalone worksheet in the build without a second copy in public/.
export const dynamic = "force-static";

export async function GET() {
  const html = await readFile(join(process.cwd(), "prototypes", "academy-library-v1.1.html"));
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
