import { expect, test, type Page } from "@playwright/test";

const seededState = {
  profile: {
    onboarded: true,
    displayName: "Operator"
  },
  logs: [],
  urges: [],
  commandInputs: []
};

async function seedOnboarded(page: Page) {
  await page.addInitScript((state) => {
    window.localStorage.setItem("the-floor-state-v1", JSON.stringify(state));
  }, seededState);
}

test("onboards into the command dashboard", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "The Floor" })).toBeVisible();
  await page.getByLabel("Callsign").fill("John");
  await page.getByRole("button", { name: "Enter Command" }).click();

  await expect(page.getByText(/Hold the Floor/)).toBeVisible();
  await expect(page.getByText("Quick Check-In")).toBeVisible();
  await expect(page.getByText("What Matters Now")).toBeVisible();
});

test("logs a 4 point command day", async ({ page }) => {
  await seedOnboarded(page);
  await page.goto("/");

  await page.getByRole("button", { name: "Log Today" }).click();
  await page.getByLabel("Morning Weight").fill("234.5");
  await page.getByRole("button", { name: /Hit protein/i }).click();
  await page.getByRole("button", { name: /Bounds/i }).click();
  await page.getByRole("button", { name: /^Walk$/i }).click();
  await page.getByRole("button", { name: "Save Log" }).click();

  await expect(page.getByText("4/4")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Command", exact: true })).toBeVisible();
});

test("opens emergency mode from PWA shortcut deep link", async ({ page }) => {
  await seedOnboarded(page);
  await page.goto("/?screen=emergency");

  await expect(page.getByText("Emergency Mode")).toBeVisible();
  await page.getByRole("button", { name: "About to eat junk" }).click();

  await expect(page.getByText("Pause. Fork in the Road.")).toBeVisible();
  await expect(page.getByText("Safe Replacement")).toBeVisible();
});

test("codifies command intake into personal doctrine", async ({ page }) => {
  await seedOnboarded(page);
  await page.goto("/");

  await page.getByText("Coach Tools").click();
  await page.getByLabel("Command Intake").fill("enemy: I negotiate with cravings after 9 PM");
  await page.getByRole("button", { name: "Codify Input" }).click();

  await expect(page.getByText("Enemy logged from your words")).toBeVisible();
});

test("keeps support detail tucked away and shows win lesson evidence", async ({ page }) => {
  await page.addInitScript((state) => {
    window.localStorage.setItem("the-floor-state-v1", JSON.stringify(state));
  }, {
    ...seededState,
    logs: [
      {
        logDate: "2026-04-24",
        weight: 234,
        hitProtein: true,
        hitCalories: true,
        hitSteps: true,
        salvagedDay: false,
        win: "I walked even when I did not want to.",
        lesson: "Protein early makes night easier.",
        updatedAt: new Date().toISOString()
      }
    ]
  });

  await page.goto("/");
  await expect(page.getByText("Daily Support Snapshot")).toHaveCount(0);
  await page.getByText("Coach Tools").click();
  await expect(page.getByText("Strength")).toBeVisible();

  await page.goto("/?screen=evidence");
  await expect(page.getByText("Win / Lesson Log")).toBeVisible();
  await expect(page.getByText("I walked even when I did not want to.")).toBeVisible();
  await expect(page.getByText("Protein early makes night easier.")).toBeVisible();
});

test("keeps native shell controls fixed inside the viewport", async ({ page, isMobile }) => {
  test.skip(!isMobile, "Mobile shell behavior is the regression target.");
  await seedOnboarded(page);
  await page.goto("/");

  const viewport = page.viewportSize();
  expect(viewport).not.toBeNull();

  const navBox = await page.locator("nav").boundingBox();
  const emergencyBox = await page.getByRole("button", { name: "I'm About to Break" }).last().boundingBox();

  expect(navBox).not.toBeNull();
  expect(emergencyBox).not.toBeNull();
  const navTop = navBox!.y;
  const navBottom = navBox!.y + navBox!.height;
  const emergencyTop = emergencyBox!.y;
  const emergencyBottom = emergencyBox!.y + emergencyBox!.height;

  expect(navBottom).toBeLessThanOrEqual(viewport!.height);
  expect(navTop).toBeGreaterThan(0);
  expect(emergencyBottom).toBeLessThanOrEqual(navTop + 4);
  expect(emergencyTop).toBeGreaterThan(0);
});

test("settings exposes diagnostics, backup export, and backup import", async ({ page }) => {
  await seedOnboarded(page);
  await page.goto("/?screen=settings");

  await page.getByRole("button", { name: "Targets" }).click();
  await page.getByLabel("Protein Target").fill("135");
  await page.getByRole("spinbutton", { name: "Calories" }).fill("2100");
  await page.getByLabel("Step Goal").fill("6000");
  await page.getByLabel("Protein Label").fill("Fuel");
  await page.getByRole("button", { name: "Score Weigh-In" }).click();
  await page.getByRole("button", { name: "Save Settings" }).click();
  await page.getByRole("navigation").getByRole("button", { name: "Home" }).click();
  await expect(page.getByText("0/3")).toBeVisible();
  await expect(page.getByRole("button", { name: /Fuel 135g/i })).toBeVisible();
  await expect(page.getByRole("button", { name: /Weigh/i })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Walk 6k steps/i })).toBeVisible();

  await page.goto("/?screen=settings");
  await page.getByRole("button", { name: "System" }).click();
  await page.getByRole("button", { name: "Run System Check" }).click();
  await expect(page.getByText(/AI:/)).toBeVisible();

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export Backup" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toContain("the-floor-backup");

  await page.locator('input[type="file"]').setInputFiles({
    name: "backup.json",
    mimeType: "application/json",
    buffer: Buffer.from(
      JSON.stringify({
        profile: {
          onboarded: true,
          displayName: "Imported"
        },
        logs: [],
        urges: [],
        commandInputs: []
      })
    )
  });
  await expect(page.getByText("Backup imported.")).toBeVisible();
});

test("applies an operating mode preset", async ({ page }) => {
  await seedOnboarded(page);
  await page.goto("/?screen=settings");

  await page.getByRole("button", { name: "Recovery" }).click();
  await page.getByRole("button", { name: "Save Settings" }).click();
  await page.getByRole("navigation").getByRole("button", { name: "Home" }).click();

  await expect(page.getByText(/Mode recovery/i)).toBeVisible();
  await expect(page.getByText("Daily Lens")).toBeVisible();
  await expect(page.getByText("0/3")).toBeVisible();
  await expect(page.getByRole("button", { name: /Walk/i })).toHaveCount(0);
});

test("applies a home layout preset", async ({ page }) => {
  await seedOnboarded(page);
  await page.goto("/?screen=settings");

  await page.getByRole("button", { name: "Home" }).first().click();
  await page.getByRole("button", { name: "Lean" }).click();
  await page.getByRole("button", { name: "Save Settings" }).click();
  await page.getByRole("navigation").getByRole("button", { name: "Home" }).click();

  await expect(page.getByText("Daily Lens")).toBeVisible();
  await expect(page.getByText("What Matters Now")).toBeVisible();
  await expect(page.getByText("Quick Check-In")).toHaveCount(0);
  await expect(page.getByText("Command Stats")).toHaveCount(0);
  await expect(page.getByText("Coach Tools")).toHaveCount(0);
});

test("manifest has install-grade metadata and shortcuts", async ({ request }) => {
  const response = await request.get("/manifest.webmanifest");
  expect(response.ok()).toBeTruthy();
  const manifest = await response.json();

  expect(manifest.display).toBe("standalone");
  expect(manifest.icons.some((icon: { src: string }) => icon.src === "/icon-192.png")).toBeTruthy();
  expect(manifest.icons.some((icon: { src: string }) => icon.src === "/icon-512.png")).toBeTruthy();
  expect(manifest.shortcuts.map((shortcut: { name: string }) => shortcut.name)).toEqual(
    expect.arrayContaining(["Emergency", "Log Today", "Evidence Log"])
  );
});

test("status endpoint reports provider readiness without secrets", async ({ request }) => {
  const response = await request.get("/api/status");
  expect(response.ok()).toBeTruthy();
  const status = await response.json();

  expect(status).toHaveProperty("aiProvider");
  expect(status).toHaveProperty("openAiConfigured");
  expect(status).toHaveProperty("nvidiaConfigured");
  expect(status).toHaveProperty("supabaseConfigured");
});
