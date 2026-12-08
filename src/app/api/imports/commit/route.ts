import { importRoute } from "@/server/import-route";
import { commitImport } from "@/server/imports";

export function POST(request: Request) {
  return importRoute(request, async (data) => {
    const result = await commitImport(data);
    return "report" in result
      ? Response.json(result.report)
      : Response.json(
          { error: result.error, preview: result.preview },
          { status: result.status },
        );
  });
}
