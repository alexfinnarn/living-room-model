// Compares the five views with saved pictures, to catch changes nobody meant to
// make. It says nothing about how close the room is to the photos.
//
//   npm run views        compare with the saved pictures
//   npm run views:save   save new ones
import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";

const names = ["entry", "guitar", "tv", "low", "hall"];

// Opens the built page, which `change` may edit first, with one kind of drawing.
async function open(page, backend, change = (html) => html) {
  const errors = [],
    html = change(await readFile("dist/Living-Room.html", "utf8"));
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    // A light map that does not fit is only a warning on the page.
    if (m.type() === "error" || m.text().includes("baked light"))
      errors.push(m.text());
  });
  // Served at localhost, as browsers allow WebGPU only on secure pages.
  await page.route("**/*", (route) =>
    new URL(route.request().url()).pathname === "/"
      ? route.fulfill({ contentType: "text/html; charset=utf-8", body: html })
      : route.fulfill({ status: 204 }),
  );
  if (backend === "webgl")
    await page.addInitScript(() =>
      Object.defineProperty(Navigator.prototype, "gpu", { value: undefined }),
    );
  await page.goto("http://localhost/");
  // The message goes away after the first picture, or says what went wrong.
  await expect(page.locator("output")).toHaveCount(0, { timeout: 60_000 });
  await expect(page.locator("canvas")).toHaveAttribute("data-backend", backend);
  // Only the room, so that fonts and buttons cannot change the result.
  await page.addStyleTag({
    content: "body > :not(canvas) { display: none !important }",
  });
  return errors;
}

test("the five views match the saved pictures", async ({ page }, info) => {
  const errors = await open(page, info.project.name);
  for (const [i, name] of names.entries()) {
    await page.keyboard.press(String(i + 1));
    await expect.soft(page).toHaveScreenshot(`${i + 1}-${name}.webp`);
  }
  expect(errors).toEqual([]);
});

// The comparison is only worth having if it notices something missing.
test("a hidden TV does not match", async ({ page }, info) => {
  await open(page, info.project.name, (html) => {
    const hidden = html.replace(
      /\.name\s*=\s*"TV (bezel|screen)"/g,
      '.visible = !"TV $1"',
    );
    expect(html.length - hidden.length).not.toBe(0);
    return hidden;
  });
  await page.keyboard.press("3");
  await expect(page).not.toHaveScreenshot("3-tv.webp");
});

test("an image that does not load is an error", async ({ page }, info) => {
  const errors = await open(page, info.project.name, (html) => {
    const broken = html.replace("data:image/jpeg;base64,", "$&AAAA");
    expect(broken).not.toBe(html);
    return broken;
  });
  expect(errors.join()).toContain("An image did not load");
});
