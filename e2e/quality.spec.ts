import { expect, Page, test } from "@playwright/test";
import { cartSheet, readStoredCart } from "./support/cart";
import { createTestOrder, db, resetTestUserData } from "./support/db";
import { signedInState } from "./support/test_user";

const firstProduct = (restaurantName: string) =>
  db.product.findFirstOrThrow({
    where: { restaurant: { name: restaurantName } },
    orderBy: { name: "asc" },
  });

const imageAttributes = (page: Page) =>
  page.locator("img").evaluateAll((images) =>
    images.map((image) => ({
      alt: image.getAttribute("alt"),
      sizes: image.getAttribute("sizes"),
      srcset: image.getAttribute("srcset") ?? "",
      src: image.getAttribute("src") ?? "",
      fetchPriority: image.getAttribute("fetchpriority"),
    })),
  );

test.describe("Q1: imagens", () => {
  test("nenhuma imagem pede qualidade 100 nem usa sizes 100%", async ({
    page,
  }) => {
    const restaurant = await db.restaurant.findFirstOrThrow({
      where: { name: "Pizza Hut" },
    });
    const product = await firstProduct("Pizza Hut");

    for (const path of [
      "/",
      `/restaurants/${restaurant.id}`,
      `/products/${product.id}`,
    ]) {
      await page.goto(path);
      await expect(page.locator("img").first()).toBeVisible();

      for (const image of await imageAttributes(page)) {
        expect(image.sizes, `${path} ${image.alt}`).not.toBe("100%");
        expect(
          `${image.src} ${image.srcset}`,
          `${path} ${image.alt}`,
        ).not.toMatch(/[?&]q=100\b/);
      }
    }
  });

  test("a imagem principal carrega com prioridade e o avatar pede o tamanho em que aparece", async ({
    page,
  }) => {
    const restaurant = await db.restaurant.findFirstOrThrow({
      where: { name: "Pizza Hut" },
    });
    await page.goto(`/restaurants/${restaurant.id}`);

    const images = page.getByRole("img", { name: "Pizza Hut" });
    await expect(images).toHaveCount(2);
    await expect(images.first()).toHaveAttribute("fetchpriority", "high");

    await expect(images.nth(1)).toHaveAttribute("sizes", "40px");
  });

  test("o primeiro banner da home carrega com prioridade", async ({ page }) => {
    await page.goto("/");
    await expect(
      page.getByRole("img", { name: "até 30% de desconto em Pizzas" }),
    ).toHaveAttribute("fetchpriority", "high");
  });
});

test.describe("logado", () => {
  test.use({ storageState: signedInState });
  test.beforeEach(resetTestUserData);

  test("Q2: Meus Pedidos não envia a descrição dos produtos", async ({
    page,
  }) => {
    const { products } = await createTestOrder({
      restaurantName: "Pizza Hut",
      productCount: 2,
    });
    const { description } = await db.product.findUniqueOrThrow({
      where: { id: products[0].product.id },
    });

    const response = await page.request.get("/orders");
    const html = await response.text();

    expect(html).toContain(products[0].product.name);
    expect(html).not.toContain(description.slice(0, 40));
  });

  test("Q10: o produto de outro restaurante pede confirmação antes de trocar a sacola", async ({
    page,
  }) => {
    const burger = await firstProduct("The Burguer King");
    const pizza = await firstProduct("Pizza Hut");
    const addButton = page.getByRole("button", {
      name: "Adicionar ao carrinho",
    });

    await page.goto(`/products/${burger.id}`);
    await addButton.click();
    await expect(cartSheet(page).getByText(burger.name)).toBeVisible();

    await page.goto(`/products/${pizza.id}`);
    await addButton.click();
    await page.getByRole("button", { name: "Cancelar" }).click();
    expect(await readStoredCart(page)).toEqual([
      expect.objectContaining({ id: burger.id }),
    ]);

    await addButton.click();
    await page
      .getByRole("button", { name: "Limpar e Adicionar Produto" })
      .click();
    await expect(cartSheet(page).getByText(pizza.name)).toBeVisible();
    expect(await readStoredCart(page)).toEqual([
      expect.objectContaining({ id: pizza.id, quantity: 1 }),
    ]);
  });
});

test("Q3: as consultas frequentes têm índice", async () => {
  const indexes = await db.$queryRaw<{ indexname: string }[]>`
    SELECT indexname FROM pg_indexes WHERE schemaname = 'public'`;

  expect(indexes.map(({ indexname }) => indexname)).toEqual(
    expect.arrayContaining([
      "Order_userId_createdAt_idx",
      "Order_createdAt_idx",
      "OrderProduct_orderId_idx",
      "Product_restaurantId_categoryId_idx",
      "Product_categoryId_idx",
    ]),
  );
});

test("Q6: a home e o menu listam as categorias na mesma ordem", async ({
  page,
}) => {
  const names = (await db.category.findMany({ orderBy: { name: "asc" } })).map(
    ({ name }) => name,
  );

  await page.goto("/");
  await expect(page.locator('a[href^="/categories/"]')).toHaveText(names);

  await page.getByRole("button", { name: "Abrir menu" }).click();
  await expect(
    page.getByRole("navigation", { name: "Categorias" }).getByRole("link"),
  ).toHaveText(names);
});

test("Q8: o botão voltar da página do restaurante volta para a página anterior", async ({
  page,
}) => {
  await page.goto("/restaurants/recommended");
  await page.locator('a[href^="/restaurants/"]').first().click();
  await expect(page).toHaveURL(/\/restaurants\/[^/]+$/);

  await page.getByRole("button", { name: "Voltar" }).click();
  await expect(page).toHaveURL("/restaurants/recommended");
});

test("Q13: a quantidade do produto fica entre 1 e 99", async ({ page }) => {
  const product = await firstProduct("Pizza Hut");
  await page.goto(`/products/${product.id}`);

  const decrease = page.getByRole("button", { name: "Diminuir quantidade" });
  const increase = page.getByRole("button", { name: "Aumentar quantidade" });
  await expect(decrease).toBeDisabled();

  for (let quantity = 1; quantity < 99; quantity++) await increase.click();

  await expect(increase).toBeDisabled();
  await expect(page.getByText("99", { exact: true })).toBeVisible();
  await expect(decrease).toBeEnabled();
});
