import type { ImportOptions, ImportReport } from "@/domain/import-api";
import type { Prisma } from "@/generated/prisma/client";

export type ImportReceipt = {
  fileHash: string;
  report: ImportReport;
  options?: ImportOptions;
};

export async function findImportReceipts(
  db: Prisma.TransactionClient,
  fileHashes: readonly string[],
): Promise<Map<string, ImportReceipt>> {
  if (fileHashes.length === 0) return new Map();

  const rows = await db.$queryRaw<{ receipt: string }[]>`
    SELECT entry.value AS receipt
    FROM "Shot", json_each("Shot"."importReceipts") AS entry
    WHERE "Shot"."importReceipts" IS NOT NULL
      AND json_extract(entry.value, '$.fileHash') IN (
        SELECT value FROM json_each(${JSON.stringify(fileHashes)})
      )
  `;
  return new Map(
    rows.map(({ receipt }) => {
      const parsed = JSON.parse(receipt) as ImportReceipt;
      return [parsed.fileHash, parsed];
    }),
  );
}

export async function findImportReceipt(
  db: Prisma.TransactionClient,
  fileHash: string,
) {
  return (await findImportReceipts(db, [fileHash])).get(fileHash) ?? null;
}
