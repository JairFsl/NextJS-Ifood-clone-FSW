import { expect, Page, test } from "@playwright/test";
import { db } from "./support/db";
import { signedInState } from "./support/test_user";

const WIDTHS = [375, 768, 1280, 1920];
const CONTAINER_WIDTH = 1280;

async function findPages() {
  const restaurant = await db.restaurant.findFirstOrThrow({
    where: { name: "Pizza Hut" },
    include: { products: { take: 1 } },
  });
  return {
    home: "/",
    restaurant: `/restaurants/${restaurant.id}`,
    product: `/products/${restaurant.products[0].id}`,
    restaurants: "/restaurants/recommended",
    products: "/products/recommended",
  };
}

const horizontalOverflow = (page: Page) =>
  page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );

/** Number of cards in the first row of a list page grid. */
async function columnsInFirstRow(page: Page, cardSelector: string) {
  await expect(page.locator(cardSelector).first()).toBeVisible();
  const tops = await page
    .locator(cardSelector)
    .evaluateAll((cards) =>
      cards.map((card) => Math.round(card.getBoundingClientRect().top)),
    );
  return tops.filter((top) => top === tops[0]).length;
}

for (const width of WIDTHS) {
  test(`D5: nenhuma página rola na horizontal em ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });

    for (const path of Object.values(await findPages())) {
      await page.goto(path);
      expect(await horizontalOverflow(page), path).toBe(0);
    }
  });
}

test("D5: conteúdo e barras fixas ficam no container central em 1920px", async ({
  page,
}) => {
  const pages = await findPages();
  await page.setViewportSize({ width: 1920, height: 900 });

  await page.goto(pages.home);
  const container = await page
    .locator("body > div.max-w-screen-xl")
    .boundingBox();
  expect(container?.width).toBe(CONTAINER_WIDTH);
  expect(container?.x).toBe((1920 - CONTAINER_WIDTH) / 2);

  await page.goto(pages.product);
  const bar = page
    .getByRole("button", { name: "Adicionar ao carrinho" })
    .locator("xpath=ancestor::div[contains(@class,'fixed')][1]");
  expect((await bar.boundingBox())?.width).toBe(CONTAINER_WIDTH);
});

for (const { width, restaurants, products } of [
  { width: 375, restaurants: 1, products: 2 },
  { width: 768, restaurants: 2, products: 3 },
  { width: 1280, restaurants: 3, products: 4 },
]) {
  test(`D5: grades de lista em ${width}px`, async ({ page }) => {
    const pages = await findPages();
    await page.setViewportSize({ width, height: 900 });

    await page.goto(pages.restaurants);
    expect(await columnsInFirstRow(page, 'a[href^="/restaurants/"]')).toBe(
      restaurants,
    );

    await page.goto(pages.products);
    expect(
      await columnsInFirstRow(
        page,
        'a[href^="/products/"]:not([href$="/recommended"])',
      ),
    ).toBe(products);
  });
}

test("D5: no desktop a foto e os detalhes ficam lado a lado", async ({
  page,
}) => {
  const pages = await findPages();
  await page.setViewportSize({ width: 1280, height: 900 });

  for (const [path, heading] of [
    [pages.restaurant, "Pizza Hut"],
    [pages.product, null],
  ] as const) {
    await page.goto(path);
    const image = await page.locator("img").first().boundingBox();
    const title = heading
      ? page.getByText(heading, { exact: true }).first()
      : page.locator("div.text-2xl.font-bold").first();
    const titleBox = await title.boundingBox();

    expect(titleBox!.x, path).toBeGreaterThan(image!.x + image!.width);
    expect(titleBox!.y, path).toBeLessThan(image!.y + image!.height);
  }
});

test("R: nome das categorias cabe no botão em 375px", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");

  const categories = page.locator('a[href^="/categories/"]');
  await expect(categories.first()).toBeVisible();
  const overflowing = await categories.evaluateAll((links) =>
    links
      .filter((link) => link.scrollWidth > link.clientWidth)
      .map((link) => link.textContent),
  );

  expect(overflowing).toEqual([]);
});

test("R: itens da sacola cabem na sacola em 375px, com a lixeira inteira", async ({
  page,
}) => {
  const product = await db.product.findFirstOrThrow({
    where: { name: "Hawaiian Pizza", restaurant: { name: "Pizza Hut" } },
  });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(`/products/${product.id}`);
  await page.getByRole("button", { name: "Adicionar ao carrinho" }).click();

  const sheet = page.getByRole("dialog").filter({ hasText: "Sacola" });
  const remove = sheet.getByRole("button", { name: "Remover da sacola" });
  await expect(remove).toBeVisible();
  const sheetBox = await sheet.boundingBox();
  const removeBox = await remove.boundingBox();

  expect(removeBox!.width).toBe(32);
  expect(removeBox!.x + removeBox!.width).toBeLessThanOrEqual(
    sheetBox!.x + sheetBox!.width - 16,
  );
});

test.describe("logado", () => {
  test.use({ storageState: signedInState });

  test("R: ícones do menu mantêm o tamanho no celular", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/");
    await page.getByRole("button", { name: "Abrir menu" }).click();

    const menu = page.getByRole("dialog").filter({ hasText: "Minha conta" });
    await expect(menu.getByRole("link", { name: "Minha conta" })).toBeVisible();
    const iconWidths = await menu
      .getByRole("link")
      .locator("svg")
      .evaluateAll((icons) =>
        icons.map((icon) => icon.getBoundingClientRect().width),
      );

    expect(iconWidths.length).toBeGreaterThan(0);
    expect(Math.min(...iconWidths)).toBe(24);
  });

  test("D5: menu lateral rola em telas baixas", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 600 });
    await page.goto("/");
    await page.getByRole("button", { name: "Abrir menu" }).click();

    const logout = page.getByRole("button", { name: "Sair da conta" });
    await logout.scrollIntoViewIfNeeded();
    await expect(logout).toBeInViewport();
  });
});
