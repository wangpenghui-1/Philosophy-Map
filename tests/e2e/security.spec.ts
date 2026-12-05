import { expect, test } from "@playwright/test";

test("security headers preserve chat and WebGL application boot", async ({ page, request }) => {
  const browserErrors: string[] = [];
  page.on("pageerror", (error) => browserErrors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") browserErrors.push(message.text());
  });

  const chat = await page.goto("/chat");
  expect(chat?.status()).toBe(200);
  expect(chat?.headers()["content-security-policy"]).toContain("script-src 'self' 'nonce-");
  expect(chat?.headers()["content-security-policy"]).not.toContain("'unsafe-eval'");
  expect(chat?.headers()["x-content-type-options"]).toBe("nosniff");
  expect(chat?.headers()["x-request-id"]).toBeTruthy();
  await expect(page.getByRole("heading", { name: "有据可查的哲学对话" })).toBeVisible();

  const explore = await page.goto("/explore");
  expect(explore?.status()).toBe(200);
  await expect(page.getByRole("region", { name: "思想星图3D地球" })).toBeVisible();
  await expect(page.locator("canvas")).toHaveCount(1);
  await page.waitForTimeout(1_000);

  expect(browserErrors).toEqual([]);

  const live = await request.get("/api/health/live");
  expect(live.status()).toBe(200);
  expect((await live.json()).data.status).toBe("alive");
  const ready = await request.get("/api/health/ready");
  expect(ready.status()).toBe(200);
  const readiness = (await ready.json()).data;
  expect(readiness.snapshotAvailable).toBe(true);
  expect(readiness.mode).toBe("static-compatible");
});

test("public pages hydrate with build-time hashes and anonymous reading skips personal APIs", async ({ page, request }) => {
  const backgroundRequests: string[] = [];
  const violations: string[] = [];
  page.on("request", (req) => {
    const { pathname } = new URL(req.url());
    if (pathname.startsWith("/api/v1/me/") || pathname.startsWith("/account") || pathname === "/chat") backgroundRequests.push(pathname);
  });
  page.on("console", (msg) => {
    if (/violates.*Content Security Policy|Refused to (load|execute).*script/i.test(msg.text())) violations.push(msg.text());
  });
  const home = await page.goto("/");
  expect(home?.headers()["content-security-policy"]).toContain("'sha256-");
  await expect(page.locator("canvas")).toBeVisible();

  const article = await page.goto("/thinker/confucius");
  expect(article?.headers()["content-security-policy"]).toContain("'strict-dynamic'");
  expect(article?.headers()["content-security-policy"]).not.toContain("'unsafe-eval'");
  expect(article?.headers()["x-request-id"]).toBeUndefined();
  await expect(page.getByRole("link", { name: "登录后收藏" })).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(1800);
  expect(backgroundRequests).toEqual([]);
  expect(violations).toEqual([]);

  // The hint is only for the UI. A stale cookie must never grant API access.
  const anonymous = await request.head("/member-session.txt");
  const stale = await request.head("/member-session.txt", { headers: { cookie: "atlas_session=expired-test-session" } });
  expect(anonymous.headers()["x-atlas-has-session"]).toBeUndefined();
  expect(stale.headers()["x-atlas-has-session"]).toBe("1");
  expect(stale.headers()["cache-control"]).toContain("no-store");
  const denied = await request.get("/api/v1/me/favorites/confucius", { headers: { cookie: "atlas_session=expired-test-session" } });
  expect(denied.status()).toBe(401);
});

test("directory landing page is shared and query results stay request-specific", async ({ request, page }) => {
  const directory = await request.get("/knowledge");
  const filtered = await request.get("/knowledge?q=Kant&type=person");
  expect(directory.headers()["content-security-policy"]).toContain("'sha256-");
  expect(filtered.headers()["content-security-policy"]).toContain("'nonce-");
  expect(filtered.headers()["cache-control"]).toContain("no-store");
  expect(await filtered.text()).toContain("关键词：Kant");
  expect(await directory.text()).not.toContain("关键词：Kant");

  await page.goto("/knowledge");
  await page.getByRole("link", { name: "下一页 →" }).click();
  await expect(page.locator(".knowledge-results-head")).toContainText(/第 2 \/ \d+ 页/);
  await page.getByRole("link", { name: "← 上一页" }).click();
  await expect(page.locator(".knowledge-results-head")).toContainText(/第 1 \/ \d+ 页/);
  await page.goto("/thinker/confucius");
  await page.getByRole("link", { name: "查看相关条目" }).click();
  await expect(page.getByRole("link", { name: "移除关键词：孔子" })).toBeVisible();
  await page.getByRole("link", { name: "清除", exact: true }).click();
  await expect(page.locator(".knowledge-active-filters")).toHaveCount(0);
});
