const wedgeAliases: Record<string, string> = {
  pw: "Pitching Wedge",
  pwedge: "Pitching Wedge",
  pitchingwedge: "Pitching Wedge",
  sw: "Sand Wedge",
  swedge: "Sand Wedge",
  sandwedge: "Sand Wedge",
  lw: "Lob Wedge",
  lwedge: "Lob Wedge",
  lobwedge: "Lob Wedge",
  gw: "Gap Wedge",
  gwedge: "Gap Wedge",
  gapwedge: "Gap Wedge",
};

export function normalizeSquareClubName(sourceName: string): {
  key: string;
  name: string;
} {
  const normalized = sourceName.trim().normalize("NFC").replace(/\s+/g, " ");
  const compact = normalized.toLowerCase().replace(/[\s-]+/g, "");
  const iron = /^([1-9])(?:iron|i)$/.exec(compact);
  const wedge = Object.hasOwn(wedgeAliases, compact)
    ? wedgeAliases[compact]
    : undefined;
  const name = iron ? `${iron[1]} Iron` : (wedge ?? normalized);

  return { key: name.toLowerCase(), name };
}
