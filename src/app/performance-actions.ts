"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { activeClubCookie, isPeriod, type Period } from "@/domain/performance";
import { getDb, initializeDb } from "@/server/db";

export async function selectPerformanceClub(clubId: string, range: Period) {
  if (typeof clubId !== "string" || !isPeriod(range)) return;

  await initializeDb();
  const club = await getDb().shot.findFirst({
    where: { clubId },
    select: { clubId: true },
  });
  if (!club) return;

  (await cookies()).set(activeClubCookie, clubId, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  redirect(`/?${new URLSearchParams({ range, club: clubId })}`);
}
