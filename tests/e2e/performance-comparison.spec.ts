import { TZDate } from "@date-fns/tz";
import { format, subDays } from "date-fns";
import { expect, test } from "@playwright/test";

test("compares each range with its preceding span using synthetic shots", async ({
  page,
}) => {
  const today = new TZDate(Date.now(), "America/Denver");
  const sessions = [
    {
      offset: 1,
      rows: [
        "Comparison Iron,0,145,170,L2",
        "Comparison Iron,1,155,,R2",
        "Comparison Hybrid,0,170,192,R3",
      ],
    },
    {
      offset: 32,
      rows: ["Comparison Iron,0,140,160,R4", "Comparison Wedge,0,92,102,R3"],
    },
    { offset: 100, rows: ["Comparison Iron,0,130,150,R4"] },
    { offset: 190, rows: ["Comparison Iron,0,120,145,L1"] },
    { offset: 380, rows: ["Comparison Iron,0,100,130,L2"] },
  ];
  for (const { offset, rows } of sessions) {
    const date = format(subDays(today, offset), "d MMM. yyyy");
    const response = await page.request.post("/api/imports/commit", {
      multipart: {
        file: {
          name: `comparison-${offset}.csv`,
          mimeType: "text/csv",
          buffer: Buffer.from(
            [
              `Dates,12:00 ${date},Place,Practice`,
              "Club,Index,Carry(yd),Total(yd),Offline(yd)",
              ...rows,
            ].join("\n"),
          ),
        },
        options: "{}",
      },
    });
    expect(response.ok()).toBeTruthy();
  }

  await page.setViewportSize({ width: 1280, height: 850 });
  await page.goto("/");
  const club = page.getByRole("combobox", { name: "Club", exact: true });
  await club.selectOption({ label: "Comparison Iron" });

  const chart = page.getByRole("region", { name: "Distance over time" });
  const dateControl = chart.getByRole("combobox", { name: "Chart date" });
  const summary = page.getByRole("region", {
    name: "Comparison Iron averages",
  });
  const metric = (label: string) =>
    summary.locator(".performance-metric").filter({
      has: page.getByText(label, { exact: true }),
    });
  const carry = metric("Carry");
  await expect(carry).toContainText("150.0 yd");
  await expect(carry.locator(".performance-comparison")).toContainText(
    "Previous 140.0 yd",
  );
  await expect(carry).toContainText("Change +10.0 yd");
  await expect(metric("Total")).toContainText("1 of 2 shots measured");
  await expect(metric("Offline distance")).toContainText("Change L 4.0 yd");

  const deviation = page.locator(".performance-detail-metric").filter({
    has: page.getByText("Carry standard deviation", { exact: true }),
  });
  await expect(deviation.locator("dd > strong")).toHaveText("7.1 yd");
  await expect(deviation.locator(".performance-comparison")).toContainText(
    "1 of 1 shot measured",
  );
  await expect(
    deviation
      .locator(".performance-comparison")
      .getByText("Unavailable", { exact: true }),
  ).toHaveCount(2);

  const latest = format(subDays(today, 1), "yyyy-MM-dd");
  const aligned = format(subDays(today, 2), "yyyy-MM-dd");
  const sourceDate = format(subDays(today, 32), "MMM d, yyyy");
  const alignedDate = format(subDays(today, 2), "MMM d, yyyy");
  const previousDot = chart.locator('circle[data-previous-distance="carry"]');
  await expect(previousDot).toHaveCount(1);
  await expect(previousDot).toHaveAttribute("data-bucket-key", aligned);
  await expect(
    chart.getByText("Previous carry", { exact: true }),
  ).toBeVisible();
  await expect(dateControl).toHaveValue(latest);
  await previousDot.hover();
  const tooltip = chart.locator(".performance-tooltip");
  await expect(tooltip).toContainText(sourceDate);
  await expect(tooltip).toContainText(alignedDate);
  await expect(tooltip).toContainText("160.0 yd");

  await previousDot.click();
  await expect(dateControl).toHaveValue(aligned);
  const detail = chart.locator(".performance-date-values");
  await expect(detail).toContainText(sourceDate);
  await expect(detail).toContainText(alignedDate);
  await expect(detail).toContainText("140.0 yd");
  await dateControl.focus();
  await expect(dateControl).toBeFocused();
  await dateControl.selectOption(latest);
  await expect(dateControl).toHaveValue(latest);

  const range = page.getByRole("combobox", { name: "Date range" });
  const windows = page.locator(".performance-windows");
  const readable = (offset: number) =>
    format(subDays(today, offset), "MMM d, yyyy");
  for (const [label, days, previousCarry] of [
    ["1 month", 30, "140.0"],
    ["3 months", 90, "130.0"],
    ["6 months", 180, "120.0"],
    ["1 year", 365, "100.0"],
  ] as const) {
    await range.selectOption({ label });
    await expect(windows).toContainText(
      `Current ${readable(days - 1)} – ${readable(0)}`,
    );
    await expect(windows).toContainText(
      `Previous ${readable(2 * days - 1)} – ${readable(days)}`,
    );
    await expect(club.locator("option:checked")).toHaveText("Comparison Iron");
    await expect(carry.locator(".performance-comparison")).toContainText(
      `Previous ${previousCarry} yd`,
    );
  }
  await expect((await chart.boundingBox())!.x).toBeLessThan(
    (await summary.boundingBox())!.x,
  );

  await range.selectOption("1m");
  await expect(carry.locator(".performance-comparison")).toContainText(
    "Previous 140.0 yd",
  );
  await page.setViewportSize({ width: 320, height: 800 });
  await expect(summary).toBeVisible();
  await expect(chart).toBeVisible();
  expect((await summary.boundingBox())!.y).toBeLessThan(
    (await chart.boundingBox())!.y,
  );
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
    .toBe(320);

  await club.selectOption({ label: "Comparison Wedge" });
  const wedge = page.getByRole("region", { name: "Comparison Wedge averages" });
  await expect(wedge).toContainText("Previous 92.0 yd");
  await expect(chart).toContainText(
    "No carry or total measurements in the current period.",
  );
  await expect(detail).toContainText("92.0 yd");
  await expect(previousDot).toBeVisible();
  await expect(dateControl).toHaveCount(0);

  await club.selectOption({ label: "Comparison Hybrid" });
  await expect(chart).toContainText(
    "No carry or total measurements in the previous period.",
  );
  await expect(detail).toContainText("170.0 yd");
  await expect(previousDot).toHaveCount(0);
});
