import { importRoute } from "@/server/import-route";
import { previewImport } from "@/server/imports";

export function POST(request: Request) {
  return importRoute(request, async (data) =>
    Response.json(await previewImport(data)),
  );
}
