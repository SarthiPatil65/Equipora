import { expect, test } from "@playwright/test";

test.describe("Equipora smoke tests", () => {
  test("homepage loads with featured products and live stats", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText("Most-requested clinical products")).toBeVisible();
    await expect(page.getByText("Categories", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Published Products")).toBeVisible();
    await expect(page.getByText("Active Regions")).toBeVisible();
  });

  test("buyer login page renders", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByText("Sign in to view all products")).toBeVisible();
    await expect(page.getByLabel("Work Email")).toBeVisible();
    await expect(page.getByLabel("Password", { exact: true })).toBeVisible();
  });

  test("admin login page renders", async ({ page }) => {
    await page.goto("/admin/login");
    await expect(page.getByText("Sign in with Access Key")).toBeVisible();
    await expect(page.getByLabel("Username")).toBeVisible();
    await expect(page.getByLabel("Secret Access Key")).toBeVisible();
  });

  test("public catalogues page renders and master PDF endpoint returns PDF", async ({
    page,
    request,
  }) => {
    await page.goto("/catalogues");
    await expect(page.getByRole("heading", { name: "PDF Product Catalogues" })).toBeVisible();

    const pdfRes = await request.get("/api/catalogues/master/pdf");
    expect(pdfRes.status()).toBe(200);
    expect(pdfRes.headers()["content-type"]).toContain("application/pdf");
    const body = await pdfRes.body();
    expect(body.byteLength).toBeGreaterThan(1000);
  });

  test("no horizontal overflow on mobile and laptop viewports", async ({ page }) => {
    const viewports = [
      { width: 390, height: 844 }, // Mobile
      { width: 1280, height: 800 }, // Laptop
    ];
    for (const vp of viewports) {
      await page.setViewportSize(vp);
      for (const route of ["/", "/catalogues", "/login", "/admin/login"]) {
        await page.goto(route);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1
        );
        expect(overflow, `Overflow on ${route} at ${vp.width}x${vp.height}`).toBe(false);
      }
    }
  });
});
