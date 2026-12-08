import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { parseImport } from "../registry";

const encoder = new TextEncoder();

function parseSquareText(
  text: string,
  options?: Parameters<typeof parseImport>[1],
) {
  const result = parseImport(encoder.encode(text), options);
  if (!result) throw new Error("Expected a recognized Square Golf export");
  return result;
}

describe("the Square Golf importer", () => {
  it("reads metadata and shorter summary rows in a multiple-club export", async () => {
    const file = await readFile(
      new URL(
        "../../../tests/fixtures/imports/square/synthetic-round.csv",
        import.meta.url,
      ),
    );
    const result = parseImport(file);
    expect(result).toMatchObject({
      sourceType: "square",
      sourceName: "Square Golf",
      session: {
        sourceStartLocal: "2025-06-16T13:20",
        sourceMode: "Driving Ranges",
        sessionType: "driving_range",
      },
      summaryRows: 2,
      blankRows: 1,
    });
    expect(
      result?.issues.filter(({ severity }) => severity === "error"),
    ).toEqual([]);
    expect(
      result?.shots.map(
        ({ sourceShotIndex, sourceRowNumber, sourceClubName, clubName }) => [
          sourceShotIndex,
          sourceRowNumber,
          sourceClubName,
          clubName,
        ],
      ),
    ).toEqual([
      [0, 4, "7 Iron", "7 Iron"],
      [1, 5, "7 Iron", "7 Iron"],
      [0, 8, "P-Wedge", "Pitching Wedge"],
    ]);
    expect(result?.shots[0].metrics).toMatchObject({
      carryDistanceYards: 131.8,
      launchDirectionDegrees: 2.2,
      offlineDistanceYards: -6.2,
      backSpinRpm: 4210,
      spinRateRpm: null,
      spinAxisDegrees: null,
      clubPathDegrees: null,
      clubSpeedMph: null,
      smashFactor: null,
    });
    expect(result?.shots[1].metrics.launchDirectionDegrees).toBe(0);
    expect(result?.shots[2].metrics.offlineDistanceYards).toBe(0);
    expect(result?.shots[0].rawValues).toMatchObject({
      "Spin Rate": "4210",
      "Club Path": "L0.0",
    });
  });

  it("preserves source line numbers, quoted raw values and a BOM across mixed record endings", () => {
    const result = parseSquareText(
      '\uFEFFDates,7:06 9 Oct 2025,Place,"Practice, indoor"\r\n' +
        '\n  "Club", "Index","Ball Speed(mph)","Carry(yd)","Remark"\r' +
        '"  Utility Iron  ",0, 93.2 ,120, "First\r\nsecond, with ""quotes"""\n' +
        "Utility Iron,1,95.6,121\r\n",
    );
    expect(result.session).toMatchObject({
      sourceStartLocal: "2025-10-09T07:06",
      sourceMode: "Practice, indoor",
    });
    expect(result.shots.map(({ sourceRowNumber }) => sourceRowNumber)).toEqual([
      4, 6,
    ]);
    expect(result.shots[0]).toMatchObject({
      sourceClubName: "  Utility Iron  ",
      sourceClubKey: "utility iron",
      clubName: "Utility Iron",
      rawValues: { Remark: 'First\r\nsecond, with "quotes"' },
    });
    expect(result.shots[1].rawValues).not.toHaveProperty("Remark");
    expect(result.issues).toEqual([]);
  });

  it("converts explicit units and treats unverified nonzero sign conventions as raw", () => {
    const result = parseSquareText(
      "Dates,09:00 2 Jun 2025,Place,Practice\n" +
        "Club,Index,Ball Speed(m/s),Carry(m),Total(ft),Offline(m),Spin Rate(rpm),Side Spin,Spin Axis(deg),ImpactHorizontal(mm),Club Speed(mph),Smash Factor,Landing Angle(deg)\n" +
        "Hybrid,1,44.704,91.44,330,L0.9144,4500,250,-12,3.2,75.3,1.33,45.6",
    );
    const [shot] = result.shots;
    expect(shot.metrics.ballSpeedMph).toBeCloseTo(100);
    expect(shot.metrics.carryDistanceYards).toBeCloseTo(100);
    expect(shot.metrics).toMatchObject({
      totalDistanceYards: 110,
      offlineDistanceYards: -1,
      spinRateRpm: 4500,
      sideSpinRpm: null,
      spinAxisDegrees: null,
      impactHorizontalMm: null,
      clubSpeedMph: 75.3,
      smashFactor: 1.33,
      landingAngleDegrees: 45.6,
    });
    expect(shot.rawValues).toMatchObject({
      "Side Spin": "250",
      "Spin Axis(deg)": "-12",
      "ImpactHorizontal(mm)": "3.2",
    });
  });

  it("accepts a confirmed ambiguous zero while keeping invalid and unverified fields unavailable", () => {
    const csv =
      "Dates,10:15 6 Dec 2025,Place,Driving Ranges\nClub,Index,Ball Speed(mph),Spin Axis,Side Spin,Club Path,ImpactHorizontal,ClubSpeed(mph),SmashFactor\n7i,0,92,0,0,L0.0,0,0,0";
    const result = parseSquareText(csv);
    expect(result.shots[0].metrics).toMatchObject({
      spinAxisDegrees: null,
      sideSpinRpm: null,
      clubPathDegrees: null,
    });
    expect(result.unavailableMetrics).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          key: "spinAxisDegrees",
          canConfirmZero: true,
        }),
        expect.objectContaining({
          key: "impactHorizontalMm",
          canConfirmZero: false,
        }),
        expect.objectContaining({ key: "clubSpeedMph", canConfirmZero: false }),
      ]),
    );

    const confirmed = parseSquareText(csv, {
      confirmedZeroMetrics: [
        "spinAxisDegrees",
        "sideSpinRpm",
        "clubPathDegrees",
        "impactHorizontalMm",
        "clubSpeedMph",
        "smashFactor",
      ],
    });
    expect(confirmed.shots[0].metrics).toMatchObject({
      spinAxisDegrees: 0,
      sideSpinRpm: 0,
      clubPathDegrees: 0,
      impactHorizontalMm: null,
      clubSpeedMph: null,
      smashFactor: null,
    });
  });

  it("keeps populated club delivery and flags only the all-zero shots", () => {
    const header =
      "Club,Index,Ball Speed(mph),Club Path,Face Angle,Attack Angle,Dynamic Loft";
    const rows = Array.from(
      { length: 16 },
      (_, index) => `7 Iron,${index},100,L0.0,R0.0,0,0`,
    );
    const csv = [
      "Dates,10:57 5 Dec 2026,Place,Practice",
      header,
      ...rows,
      "7 Iron,16,110,L0.0,L3.0,-5,21",
    ].join("\n");
    const result = parseSquareText(csv);
    expect(result.shots).toHaveLength(17);
    expect(result.issues).toContainEqual(
      expect.objectContaining({
        code: "club_delivery_placeholder",
        message: expect.stringContaining("16 shots"),
      }),
    );
    expect(result.shots[0]).toMatchObject({
      metrics: {
        ballSpeedMph: 100,
        clubPathDegrees: null,
        faceAngleDegrees: null,
        attackAngleDegrees: null,
        dynamicLoftDegrees: null,
      },
      rawValues: { "Club Path": "L0.0", "Face Angle": "R0.0" },
    });
    expect(result.shots[16].metrics).toMatchObject({
      ballSpeedMph: 110,
      clubPathDegrees: 0,
      faceAngleDegrees: -3,
      attackAngleDegrees: -5,
      dynamicLoftDegrees: 21,
    });

    const confirmed = parseSquareText(csv, {
      confirmedZeroMetrics: ["clubPathDegrees", "faceAngleDegrees"],
    });
    expect(confirmed.shots[0].metrics).toMatchObject({
      clubPathDegrees: 0,
      faceAngleDegrees: null,
    });
  });

  it("reports malformed shots and invalid cells while keeping usable rows", () => {
    const result = parseSquareText(
      "Dates,20:08 30 Feb. 2025,Place,Driving Ranges\n" +
        "Club,Index,Ball Speed(mph),Carry(yd)\n" +
        "4 Iron,0,110,130\n" +
        "4 Iron,nan,111,132\n" +
        "4 Iron,1,112,invalid\n" +
        "4 Iron,2,113,137,unexpected",
    );
    expect(result.session.sourceStartLocal).toBeNull();
    expect(result.shots.map(({ sourceRowNumber }) => sourceRowNumber)).toEqual([
      3, 5,
    ]);
    expect(result.shots[1].metrics.carryDistanceYards).toBeNull();
    expect(result.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ code: "missing_session_start", row: 1 }),
        expect.objectContaining({ code: "malformed_shot", row: 4 }),
        expect.objectContaining({
          code: "invalid_measurement",
          row: 5,
          field: "Carry(yd)",
        }),
        expect.objectContaining({ code: "malformed_shot", row: 6 }),
      ]),
    );
  });

  it("marks broken quoting and bad headers as fatal and rejects unrelated formats", () => {
    expect(
      parseSquareText(
        'Dates,10:00 6 Dec 2025,Place,Range\nClub,Index,Carry(yd)\n"5 Iron,0,100',
      ).issues,
    ).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: "invalid_csv_quoting",
          row: 3,
          fatal: true,
        }),
      ]),
    );
    expect(
      parseSquareText(
        "Dates,10:00 6 Dec 2025,Place,Range\nClub,Carry(yd)\n5 Iron,100",
      ).issues,
    ).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ code: "missing_shot_header", fatal: true }),
      ]),
    );
    expect(
      parseSquareText("Club,Index,Carry(yd),Carry(m)\n5 Iron,0,100,91.44")
        .issues,
    ).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: "invalid_shot_header",
          row: 1,
          fatal: true,
        }),
      ]),
    );
    expect(
      parseImport(encoder.encode("First name,Last name\nAlex,Smith")),
    ).toBeNull();
    expect(parseImport(Uint8Array.of(255, 254, 0, 100))).toBeNull();
  });

  it.skipIf(!process.env.SQUARE_SAMPLE_PATH)(
    "checks the private 60-shot acceptance export",
    async () => {
      const file = await readFile(process.env.SQUARE_SAMPLE_PATH!);
      const result = parseImport(file);
      expect(result?.session.sourceStartLocal).toBe("2026-12-04T20:08");
      expect(result?.summaryRows).toBe(10);
      expect(
        result?.issues.filter(({ severity }) => severity === "error"),
      ).toEqual([]);
      expect(result?.shots).toHaveLength(60);
      expect(Object.groupBy(result!.shots, ({ clubName }) => clubName)).toEqual(
        {
          "4 Iron": expect.arrayContaining([
            expect.objectContaining({ sourceRowNumber: 4, sourceShotIndex: 0 }),
          ]),
          "5 Iron": expect.arrayContaining([
            expect.objectContaining({
              sourceRowNumber: 17,
              sourceShotIndex: 0,
            }),
          ]),
          "7 Iron": expect.arrayContaining([
            expect.objectContaining({
              sourceRowNumber: 30,
              sourceShotIndex: 0,
            }),
          ]),
          "9 Iron": expect.arrayContaining([
            expect.objectContaining({
              sourceRowNumber: 48,
              sourceShotIndex: 0,
            }),
          ]),
          "Pitching Wedge": expect.arrayContaining([
            expect.objectContaining({
              sourceRowNumber: 61,
              sourceShotIndex: 0,
            }),
          ]),
        },
      );
      const counts = Object.groupBy(result!.shots, ({ clubName }) => clubName);
      expect(
        Object.fromEntries(
          Object.entries(counts).map(([key, values]) => [key, values?.length]),
        ),
      ).toEqual({
        "4 Iron": 11,
        "5 Iron": 11,
        "7 Iron": 16,
        "9 Iron": 11,
        "Pitching Wedge": 11,
      });
      expect(result?.shots[0].metrics).toMatchObject({
        launchDirectionDegrees: -1.7,
        offlineDistanceYards: -4.5,
      });
      expect(
        result?.shots.find(({ sourceRowNumber }) => sourceRowNumber === 36)
          ?.metrics,
      ).toMatchObject({ launchDirectionDegrees: 0, offlineDistanceYards: 0 });
    },
  );
});
