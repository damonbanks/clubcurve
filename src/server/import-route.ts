import {
  ImportRequestError,
  readImportRequest,
  type ImportRequest,
} from "./import-request";
import { logger } from "./logger";

export async function importRoute(
  request: Request,
  handle: (data: ImportRequest) => Promise<Response>,
) {
  try {
    return await handle(await readImportRequest(request));
  } catch (error) {
    if (error instanceof ImportRequestError)
      return Response.json({ error: error.message }, { status: error.status });
    logger.error(
      { errorName: error instanceof Error ? error.name : "Unknown" },
      "Import request failed",
    );
    return Response.json(
      { error: "The import could not be processed. Try again." },
      { status: 500 },
    );
  }
}
