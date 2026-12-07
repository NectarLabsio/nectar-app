import { test, expect } from "@playwright/test";

const ROUTES = ["/", "/about", "/vault/senior", "/vault/junior", "/lines", "/lines/1", "/operators", "/risk", "/security", "/governance", "/portfolio", "/analytics", "/status", "/docs", "/docs/how-it-works", "/docs/depositors", "/docs/lines", "/docs/operators", "/docs/security", "/docs/contracts", "/docs/faq", "/legal/terms", "/legal/privacy", "/legal/risk"];

for (const r of ROUTES) {
  test(`renders ${r}`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => { if (m.type() === "error" && !/favicon|Failed to load resource/.test(m.text())) errors.push(m.text()); });
    const res = await page.goto(r, { waitUntil: "networkidle" });
    expect(res?.status()).toBe(200);
    await expect(page.locator("h1").first()).toBeVisible();
    await expect(page.locator("footer.site")).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, "page must not scroll sideways").toBeLessThanOrEqual(1);
    expect(errors, errors.join("\n")).toEqual([]);
  });
}

test("404 page", async ({ page }) => {
  const res = await page.goto("/does-not-exist");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
});

test("internal links resolve", async ({ page, request }) => {
  const seen = new Set<string>();
  for (const r of ["/", "/about", "/docs", "/security"]) {
    await page.goto(r);
    for (const href of await page.$$eval("a[href^='/']", (as) => as.map((a) => a.getAttribute("href")!))) seen.add(href.split("#")[0]);
  }
  for (const href of seen) expect((await request.get(href)).status(), href).toBeLessThan(400);
});

test("vault panel gates actions behind a wallet", async ({ page }) => {
  await page.goto("/vault/senior");
  await expect(page.getByRole("button", { name: "Connect wallet" }).last()).toBeEnabled();
  await page.getByRole("tab", { name: "Withdraw" }).click();
  await expect(page.getByRole("tab", { name: "Withdraw" })).toHaveAttribute("aria-selected", "true");
});

test("public APIs", async ({ request }) => {
  const s = await request.get("/api/state");
  expect(s.status()).toBe(200);
  const j = await s.json();
  expect(j.ok).toBe(true);
  expect(BigInt(j.derived.tvl)).toBeGreaterThan(0n);
  const h = await request.get("/api/oracle/health");
  expect([200, 503]).toContain(h.status());
  const hj = await h.json();
  expect(hj.collateral[0]).toHaveProperty("status");
  const f = await request.post("/api/faucet", { data: { address: "bad" } });
  expect(f.status()).toBe(400);
});

test("security headers", async ({ request }) => {
  const r = await request.get("/");
  expect(r.headers()["x-frame-options"]).toBe("DENY");
  expect(r.headers()["x-content-type-options"]).toBe("nosniff");
  expect(r.headers()["x-powered-by"]).toBeUndefined();
});
