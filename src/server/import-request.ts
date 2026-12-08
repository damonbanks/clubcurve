import { metricKeys } from "@/domain/metrics";
import { z } from "zod";

const maxFileBytes = 5 * 1024 * 1024;
const maxRequestBytes = maxFileBytes + 128 * 1024;

const optionsSchema = z.strictObject({
  startedAtLocal: z.string().max(32).optional(),
  timezone: z.string().min(1).max(128).optional(),
  location: z.string().trim().max(200).nullable().optional(),
  notes: z.string().trim().max(4000).nullable().optional(),
  clubMappings: z
    .record(z.string().max(128), z.union([z.uuid(), z.literal("new")]))
    .optional(),
  confirmedZeroMetrics: z
    .array(z.enum(metricKeys))
    .max(metricKeys.length)
    .optional(),
  acceptRowErrors: z.boolean().optional(),
  acceptPossibleDuplicate: z.boolean().optional(),
  overwriteConflicts: z.boolean().optional(),
});

export class ImportRequestError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
  }
}

export async function readImportRequest(request: Request) {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.startsWith("multipart/form-data;") || !request.body) {
    throw new ImportRequestError("Select a CSV file to upload.", 400);
  }
  if (Number(request.headers.get("content-length")) > maxRequestBytes) {
    throw new ImportRequestError("CSV files must be 5 MiB or smaller.", 413);
  }

  const reader = request.body.getReader();
  const chunks: BlobPart[] = [];
  let length = 0;
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      length += chunk.value.byteLength;
      if (length > maxRequestBytes) {
        await reader.cancel();
        throw new ImportRequestError(
          "CSV files must be 5 MiB or smaller.",
          413,
        );
      }
      chunks.push(new Uint8Array(chunk.value));
    }
  } finally {
    reader.releaseLock();
  }

  let form: FormData;
  try {
    form = await new Response(new Blob(chunks), {
      headers: { "content-type": contentType },
    }).formData();
  } catch {
    throw new ImportRequestError("The uploaded form is invalid.", 400);
  }
  const file = form.get("file");
  if (!(file instanceof File) || !file.size || !/\.csv$/i.test(file.name)) {
    throw new ImportRequestError("Select a non-empty .csv file.", 400);
  }
  if (file.size > maxFileBytes)
    throw new ImportRequestError("CSV files must be 5 MiB or smaller.", 413);
  let options: unknown;
  try {
    options = JSON.parse(String(form.get("options") ?? "{}"));
  } catch {
    throw new ImportRequestError("Import options must be valid JSON.", 400);
  }
  const validated = optionsSchema.safeParse(options);
  if (!validated.success) {
    throw new ImportRequestError(validated.error.issues[0].message, 400);
  }
  return {
    bytes: new Uint8Array(await file.arrayBuffer()),
    filename: file.name.split(/[/\\]/).pop()!.slice(0, 255),
    options: validated.data,
  };
}

export type ImportRequest = Awaited<ReturnType<typeof readImportRequest>>;
