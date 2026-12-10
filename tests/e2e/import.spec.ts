import { readFile } from "node:fs/promises";
import { TZDate } from "@date-fns/tz";
import { format, subDays } from "date-fns";
import { expect, test, type Page } from "@playwright/test";

const syntheticPath = "tests/fixtures/imports/square/synthetic-round.csv";

async function preview(page: Page, filename: string, bytes: Buffer) {
  await page.goto("/imports");
  await page
    .getByLabel("Square Golf CSV files")
    .setInputFiles({ name: filename, mimeType: "text/csv", buffer: bytes });
  await expect(
    page.getByRole("heading", { name: "Review import" }),
  ).toBeVisible();
}

test("remembers the dashboard club and refreshes history and performance after deletion", async ({
  page,
}) => {
  await page.goto("/");
  const empty = page.getByRole("heading", { name: "No shots yet" });
  const startedEmpty = await empty.isVisible();
  const day = format(new TZDate(Date.now(), "America/Denver"), "d MMM. yyyy");
  const sessions = [];
  for (const [hour, club] of [
    ["11", "Delete Test Iron"],
    ["12", "Delete Test Wedge"],
  ]) {
    const response = await page.request.post("/api/imports/commit", {
      multipart: {
        file: {
          name: `${club}.csv`,
          mimeType: "text/csv",
          buffer: Buffer.from(
            `Dates,${hour}:23 ${day},Place,Practice\nClub,Index,Carry(yd),Total(yd),Offline(yd)\n${club},0,100,110,L8\n`,
          ),
        },
        options: "{}",
      },
    });
    expect(response.ok()).toBeTruthy();
    const { sessionId } = await response.json();
    sessions.push(`/sessions/${sessionId}`);
  }
  const [ironSession, wedgeSession] = sessions;

  await page.goto("/");
  const club = page.getByRole("combobox", { name: "Club", exact: true });
  const range = page.getByRole("combobox", { name: "Date range" });
  const nav = page.getByRole("navigation", { name: "Main navigation" });
  const ironId = await club
    .getByRole("option", { name: "Delete Test Iron" })
    .getAttribute("value");
  const [wedgeId] = await club.selectOption({ label: "Delete Test Wedge" });
  await expect(club).toHaveValue(wedgeId);
  await range.selectOption("3m");
  await expect(club).toHaveValue(wedgeId);
  await expect(page).toHaveURL(/range=3m/);
  await nav.getByRole("link", { name: "Sessions", exact: true }).click();
  await nav.getByRole("link", { name: "Performance", exact: true }).click();
  await expect(club).toHaveValue(wedgeId);
  await expect(range).toHaveValue("1m");
  await page.goto(`/?club=${ironId}`);
  await expect(club).toHaveValue(ironId!);
  await page.goto("/?club=unavailable");
  await expect(club).toHaveValue(wedgeId);

  await nav.getByRole("link", { name: "Sessions", exact: true }).click();
  await page.locator(`a[href="${wedgeSession}"]`).click();
  const deleteButton = page.getByRole("button", { name: "Delete session" });
  const confirmation = page.getByRole("dialog", {
    name: "Delete this session?",
  });
  await deleteButton.click();
  await confirmation.getByRole("button", { name: "Cancel" }).click();
  await expect(confirmation).toBeHidden();
  await expect(page.getByText("Delete Test Wedge · 1")).toBeVisible();
  await deleteButton.click();
  await confirmation.getByRole("button", { name: "Delete session" }).click();
  await expect(page).toHaveURL(/\/sessions$/);
  await expect(page.locator(`a[href="${wedgeSession}"]`)).toHaveCount(0);
  await expect(page.locator(`a[href="${ironSession}"]`)).toBeVisible();
  await nav.getByRole("link", { name: "Performance", exact: true }).click();
  await expect(
    club.getByRole("option", { name: "Delete Test Wedge" }),
  ).toHaveCount(0);
  if (startedEmpty) {
    await expect(club).toHaveValue(ironId!);
    await expect(
      page.getByRole("region", { name: "Delete Test Iron averages" }),
    ).toContainText("1 shot");
  }
  const oldDetail = await page.goto(wedgeSession);
  expect(oldDetail?.status()).toBe(404);

  await page.goto(ironSession);
  await deleteButton.click();
  await confirmation.getByRole("button", { name: "Delete session" }).click();
  await expect(page).toHaveURL(/\/sessions$/);
  await nav.getByRole("link", { name: "Performance", exact: true }).click();
  if (startedEmpty) await expect(empty).toBeVisible();
});

test("imports a session, discovers clubs and replays the same file without writes", async ({
  page,
}) => {
  const privatePath = process.env.SQUARE_SAMPLE_PATH;
  const localToday = new TZDate(Date.now(), "America/Denver");
  const bytes = privatePath
    ? await readFile(privatePath)
    : Buffer.from(
        (await readFile(syntheticPath, "utf8")).replace(
          /Dates,[^\r\n,]+/,
          `Dates,09:10 ${format(subDays(localToday, 1), "d MMM. yyyy")}`,
        ),
      );
  const expectedCount = privatePath ? 60 : 3;
  await preview(page, "range.csv", bytes);
  await expect(
    page.getByRole("combobox", { name: "Club mapping for 7 Iron" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Import session", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Import complete" }),
  ).toBeVisible();
  await expect(
    page.getByRole("status").getByText(String(expectedCount), { exact: true }),
  ).toBeVisible();
  const sessionLink = await page
    .getByRole("link", { name: "View session" })
    .getAttribute("href");
  await page.getByRole("link", { name: "View session" }).click();
  await expect(
    page.getByRole("heading", { name: "Session summary" }),
  ).toBeVisible();
  await expect(page.getByRole("table")).toHaveCount(0);

  await preview(page, "renamed.csv", bytes);
  await page.getByRole("button", { name: "Re-import file" }).click();
  await expect(
    page.getByRole("heading", { name: "Import complete" }),
  ).toBeVisible();
  await expect(
    page.locator(".report-counts div").nth(0).locator("dd"),
  ).toHaveText("0");
  await expect(
    page.locator(".report-counts div").nth(1).locator("dd"),
  ).toHaveText("0");
  await expect(
    page.locator(".report-counts div").nth(2).locator("dd"),
  ).toHaveText(String(expectedCount));
  await expect(
    page.getByRole("link", { name: "View session" }),
  ).toHaveAttribute("href", sessionLink!);

  const second = (await readFile(syntheticPath, "utf8"))
    .replace(
      /Dates,[^\r\n,]+/,
      `Dates,09:10 ${format(localToday, "d MMM. yyyy")}`,
    )
    .replaceAll("P-Wedge", "Utility Iron");
  await preview(page, "second-session.csv", Buffer.from(second));
  await expect(
    page.getByRole("combobox", { name: "Club mapping for Utility Iron" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Import session", exact: true })
    .click();
  await page.getByRole("link", { name: "View session" }).click();
  await expect(
    page.getByRole("list", { name: "Clubs and shot counts" }),
  ).toContainText("Utility Iron");
  await page.getByRole("link", { name: "View performance" }).click();
  await expect(
    page.getByRole("heading", { name: "Club performance", exact: true }),
  ).toBeVisible();
  const clubs = page.getByRole("combobox", { name: "Club", exact: true });
  const [utilityIron] = await clubs.selectOption({ label: "Utility Iron" });
  const summary = page.getByRole("region", { name: "Utility Iron averages" });
  await expect(summary).toContainText("1 shot");
  const chart = page.getByRole("region", { name: "Distance over time" });
  await expect(chart).toContainText("Average yards by day");
  await expect(chart.locator(".recharts-bar-rectangle")).not.toHaveCount(0);
  const range = page.getByRole("combobox", { name: "Date range" });
  for (const [label, unit] of [
    ["3 months", "week"],
    ["6 months", "week"],
    ["1 year", "month"],
  ]) {
    await range.selectOption({ label });
    await expect(chart).toContainText(`Average yards by ${unit}`);
    await expect(clubs).toHaveValue(utilityIron);
  }
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await expect(chart).toBeVisible();
    const rangeBox = (await range.boundingBox())!;
    const clubBox = (await clubs.boundingBox())!;
    expect(clubBox.y).toBeCloseTo(rangeBox.y, 0);
    expect(clubBox.x).toBeGreaterThanOrEqual(rangeBox.x + rangeBox.width);
    const visibleMetrics = await page
      .locator(".performance-metric")
      .evaluateAll((cards) =>
        cards.map((card) => card.getBoundingClientRect().toJSON()),
      );
    expect(visibleMetrics).toHaveLength(3);
    expect(visibleMetrics[1].top).toBeGreaterThanOrEqual(
      visibleMetrics[0].bottom,
    );
    expect(visibleMetrics[2].top).toBeGreaterThanOrEqual(
      visibleMetrics[1].bottom,
    );
    expect((await summary.boundingBox())?.width).toBeGreaterThan(width - 40);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
  }
  await expect(page.getByRole("table")).toHaveCount(0);
});

test("uses a dismissible navigation drawer on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");

  const trigger = page.getByRole("button", { name: "Open navigation menu" });
  const drawer = page.getByRole("dialog", { name: "Menu" });

  await expect(
    page.getByRole("navigation", { name: "Main navigation" }),
  ).toHaveCount(0);
  await trigger.click();
  await expect(drawer).toBeVisible();
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await expect(
    drawer.getByRole("link", { name: "Performance" }),
  ).toHaveAttribute("aria-current", "page");
  await expect(
    drawer.getByRole("combobox", { name: "Color theme" }),
  ).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(drawer).toBeHidden();
  await expect(trigger).toBeFocused();

  await trigger.click();
  await page.mouse.click(8, 80);
  await expect(drawer).toBeHidden();

  await trigger.click();
  await drawer.getByRole("link", { name: "Sessions", exact: true }).click();
  await expect(page).toHaveURL(/\/sessions$/);
  await expect(drawer).toBeHidden();

  await trigger.click();
  await page.setViewportSize({ width: 1280, height: 850 });
  await expect(drawer).toBeHidden();
  await expect(trigger).toBeHidden();
  await expect(
    page
      .getByRole("navigation", { name: "Main navigation" })
      .getByRole("link", { name: "Sessions", exact: true }),
  ).toBeVisible();
});

test("shows a desktop workspace and inspects chart dates by touch or keyboard", async ({
  page,
}) => {
  const source = await readFile(syntheticPath, "utf8");
  const now = new TZDate(Date.now(), "America/Denver");

  for (const [offset, carry] of [
    [4, "150"],
    [2, "170"],
  ] as const) {
    const date = format(subDays(now, offset), "d MMM. yyyy");
    const uploaded = source
      .replace(/Dates,[^\r\n,]+/, `Dates,10:00 ${date}`)
      .replaceAll("7 Iron", "Testing Hybrid")
      .replace(",131.8,148.2,", `,${carry},190.0,`)
      .replace(",139.9,", ",140.0,");
    const response = await page.request.post("/api/imports/commit", {
      multipart: {
        file: {
          name: `performance-${offset}.csv`,
          mimeType: "text/csv",
          buffer: Buffer.from(uploaded),
        },
        options: "{}",
      },
    });
    expect(response.ok()).toBeTruthy();
  }

  await page.setViewportSize({ width: 1280, height: 850 });
  await page.goto("/");
  await page
    .getByRole("combobox", { name: "Club", exact: true })
    .selectOption({ label: "Testing Hybrid" });
  const chart = page.getByRole("region", { name: "Distance over time" });
  const summary = page.getByRole("region", { name: "Testing Hybrid averages" });
  const chartDate = chart.getByRole("combobox", { name: "Chart date" });
  const earlier = format(subDays(now, 4), "yyyy-MM-dd");
  const latest = format(subDays(now, 2), "yyyy-MM-dd");
  await expect(chartDate).toHaveValue(latest);
  await expect(chart.locator(".performance-date-values")).toContainText(
    "155.0 yd",
  );
  expect((await chart.boundingBox())!.x).toBeLessThan(
    (await summary.boundingBox())!.x,
  );

  await chartDate.focus();
  await expect(chartDate).toBeFocused();
  await chartDate.selectOption(earlier);
  await expect(chartDate).toHaveValue(earlier);
  await expect(chart.locator(".performance-date-values")).toContainText(
    "145.0 yd",
  );

  await page.setViewportSize({ width: 375, height: 820 });
  expect((await summary.boundingBox())!.y).toBeLessThan(
    (await chart.boundingBox())!.y,
  );
  await chart.locator(`[data-bucket-key="${latest}"]`).first().click();
  await expect(chartDate).toHaveValue(latest);
  await expect(chart.locator(".performance-date-values")).toContainText(
    "155.0 yd",
  );
});

test("shows metrics with measured coverage and updates them with the club and period", async ({
  page,
}) => {
  const today = new TZDate(Date.now(), "America/Denver");
  const header =
    "Club,Index,Ball Speed(mph),Club Speed(mph),Smash Factor,Carry(yd),Total(yd),Offline(yd),Club Path,Face Angle,Attack Angle,Dynamic Loft";
  const sessions = [
    {
      offset: 1,
      rows: [
        "Metrics Iron,0,100,80,1.40,100,110,L8,L0,R0,0,0",
        "Metrics Iron,1,120,80,0,120,120,R8,L0,L3,-5,21",
        "Metrics Wedge,0,90,0,0,80,90,L4,L0,R0,0,0",
      ],
    },
    {
      offset: 45,
      rows: ["Metrics Iron,0,110,0,0,140,138,R2,L1,R4,-3,23"],
    },
  ];
  for (const { offset, rows } of sessions) {
    const date = format(subDays(today, offset), "d MMM. yyyy");
    const response = await page.request.post("/api/imports/commit", {
      multipart: {
        file: {
          name: `metric-session-${offset}.csv`,
          mimeType: "text/csv",
          buffer: Buffer.from(
            [`Dates,14:30 ${date},Place,Practice`, header, ...rows].join("\n"),
          ),
        },
        options: "{}",
      },
    });
    expect(response.ok()).toBeTruthy();
  }

  await page.setViewportSize({ width: 1280, height: 850 });
  await page.goto("/");
  const clubs = page.getByRole("combobox", { name: "Club", exact: true });
  await clubs.selectOption({ label: "Metrics Iron" });
  const accuracy = page.getByRole("region", {
    name: "Accuracy and consistency",
  });
  const delivery = page.getByRole("region", { name: "Club delivery" });
  const rows = page.locator(".performance-detail-metric");
  const metric = (label: string) =>
    rows.filter({ has: page.getByText(label, { exact: true }) });
  await expect(accuracy).toBeVisible();
  await expect(metric("Average miss distance")).toContainText("8.0 yd");
  await expect(metric("Carry standard deviation")).toContainText("14.1 yd");
  await expect(metric("Average face-to-path")).toContainText("-3.0°");
  await expect(metric("Average face-to-path")).toContainText("1 of 2 shots");
  await expect(
    metric("Face-to-path standard deviation")
      .locator("dd > strong")
      .getByText("--", { exact: true }),
  ).toBeVisible();
  await expect(metric("Average smash factor")).toContainText("1.45");
  await expect(metric("Average smash factor")).toContainText(
    "1 reported · 1 calculated",
  );

  const range = page.getByRole("combobox", { name: "Date range" });
  await range.selectOption("3m");
  await expect(metric("Average face-to-path")).toContainText("1.0°");
  await expect(metric("Average face-to-path")).toContainText("2 of 3 shots");
  await expect(metric("Face-to-path standard deviation")).toContainText("5.7°");

  await page.setViewportSize({ width: 320, height: 800 });
  await clubs.selectOption({ label: "Metrics Wedge" });
  await expect(range).toHaveValue("3m");
  await expect(
    metric("Average face-to-path")
      .locator("dd > strong")
      .getByText("--", { exact: true }),
  ).toBeVisible();
  await expect(metric("Average face-to-path")).toContainText("0 of 1 shot");
  await expect(delivery).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Distance over time" }),
  ).toBeVisible();
  expect((await delivery.boundingBox())!.y).toBeGreaterThan(
    (await accuracy.boundingBox())!.y,
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
});
