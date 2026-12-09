import { expect, Page, test } from "@playwright/test";
import { db } from "./support/db";

const restaurantCards = 'a[href^="/restaurants/"]';

test.describe("visitante navegando", () => {
  test("0: home abre com os dados do seed", async ({ page }) => {
    await page.goto("/");

    await expect(page).toHaveURL("/");
    await expect(page.locator('a[href^="/categories/"]')).toHaveCount(
      await db.category.count(),
    );
    await expect(
      page.getByRole("heading", { name: "Restaurantes recomendados" }),
    ).toBeVisible();
    await expect(page.locator(restaurantCards).first()).toBeVisible();
  });

  test("A2: restaurantes recomendados abrem sem login", async ({ page }) => {
    await page.goto("/restaurants/recommended");

    await expect(page).toHaveURL("/restaurants/recommended");
    await expect(page.locator(restaurantCards)).toHaveCount(
      await db.restaurant.count({ where: { deliveryFee: { lte: 5 } } }),
    );
  });

  test("A1/A3: busca pela home lista os restaurantes encontrados", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByPlaceholder("Buscar Restaurantes").fill("Pizza");
    await page.keyboard.press("Enter");

    await expect(page).toHaveURL("/restaurants?search=Pizza");
    await expect(page.locator(restaurantCards).first()).toBeVisible();
  });

  test("A1/A3: busca ignora maiúsculas e minúsculas", async ({ page }) => {
    const expected = await db.restaurant.findMany({
      where: { name: { contains: "burguer", mode: "insensitive" } },
    });

    await page.goto("/restaurants?search=BURGUER");

    await expect(page.locator(restaurantCards)).toHaveCount(expected.length);
    for (const restaurant of expected) {
      await expect(
        page.getByRole("link", { name: new RegExp(restaurant.name) }),
      ).toBeVisible();
    }
  });

  test("A1/A3: busca sem resultado mostra a lista vazia", async ({ page }) => {
    await page.goto("/restaurants?search=xyzabc");

    await expect(
      page.getByRole("heading", { name: "Restaurantes Encontrados" }),
    ).toBeVisible();
    await expect(page.locator(restaurantCards)).toHaveCount(0);
  });

  test("A2: página de produto abre sem login", async ({ page }) => {
    const product = await db.product.findFirstOrThrow({
      orderBy: { name: "asc" },
    });

    await page.goto(`/products/${product.id}`);

    await expect(page.getByText(product.name).first()).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Adicionar ao carrinho" }),
    ).toBeVisible();
  });
});

test.describe("A5: página do restaurante", () => {
  const findRestaurant = () =>
    db.restaurant.findFirstOrThrow({
      where: { name: "Omni Burguer" },
      include: { categories: true },
    });

  test("mostra uma seção por categoria", async ({ page }) => {
    const restaurant = await findRestaurant();

    await page.goto(`/restaurants/${restaurant.id}`);

    await expect(
      page.getByRole("heading", { name: "Mais Pedidos" }),
    ).toBeVisible();
    for (const category of restaurant.categories) {
      await expect(
        page.getByRole("heading", { name: category.name, exact: true }),
      ).toBeVisible();
    }
  });

  for (const kept of [1, 0]) {
    test(`abre com ${kept} categoria(s)`, async ({ page }) => {
      const restaurant = await findRestaurant();
      const removed = restaurant.categories.slice(kept);
      const ids = removed.map(({ id }) => ({ id }));

      await db.restaurant.update({
        where: { id: restaurant.id },
        data: { categories: { disconnect: ids } },
      });

      try {
        const response = await page.goto(`/restaurants/${restaurant.id}`);

        expect(response?.status()).toBe(200);
        await expect(page.getByText(restaurant.name).first()).toBeVisible();
        await expect(
          page.getByRole("heading", { name: "Mais Pedidos" }),
        ).toHaveCount(kept > 0 ? 1 : 0);
        for (const category of removed) {
          await expect(
            page.getByRole("heading", { name: category.name, exact: true }),
          ).toHaveCount(0);
        }
      } finally {
        await db.restaurant.update({
          where: { id: restaurant.id },
          data: { categories: { connect: ids } },
        });
      }
    });
  }
});

test.describe("visitante: formatos e buscas", () => {
  test("C3: taxa de entrega quebrada aparece em reais", async ({ page }) => {
    const restaurant = await db.restaurant.findFirstOrThrow({
      where: { name: "The Burguer King" },
      include: { products: { take: 1 } },
    });
    await db.restaurant.update({
      where: { id: restaurant.id },
      data: { deliveryFee: 4.5 },
    });

    try {
      const fee = /R\$\s4,50/;
      await page.goto("/restaurants?search=The%20Burguer%20King");
      await expect(page.getByText(fee)).toBeVisible();

      await page.goto(`/restaurants/${restaurant.id}`);
      await expect(page.getByText(fee)).toBeVisible();

      await page.goto(`/products/${restaurant.products[0].id}`);
      await expect(page.getByText(fee)).toBeVisible();
      await expect(page.getByText("R$4.5,00")).toHaveCount(0);
    } finally {
      await db.restaurant.update({
        where: { id: restaurant.id },
        data: { deliveryFee: restaurant.deliveryFee },
      });
    }
  });

  test("C4: card de produto mantém a largura de 180px", async ({ page }) => {
    await page.goto("/");

    const card = page.locator(
      'a[href^="/products/"]:not([href$="/recommended"])',
    );
    await expect(card.first()).toBeVisible();
    expect((await card.first().boundingBox())?.width).toBe(180);
  });

  test("C7: busca com caracteres especiais chega inteira", async ({ page }) => {
    const term = "Pizza & 100% #1";

    await page.goto("/");
    await page.getByPlaceholder("Buscar Restaurantes").fill(`  ${term}  `);
    await page.keyboard.press("Enter");

    await expect(page).toHaveURL(/\/restaurants\?search=/);
    expect(new URL(page.url()).searchParams.get("search")).toBe(term);
    await expect(
      page.getByRole("heading", { name: "Restaurantes Encontrados" }),
    ).toBeVisible();
  });
});

test("D1: página /about de exemplo foi removida", async ({ page }) => {
  const response = await page.goto("/about");

  expect(response?.status()).toBe(404);
});

test.describe("D2: sugestões na página do produto", () => {
  const productLinks = (page: Page) =>
    page.locator('a[href^="/products/"]:not([href$="/recommended"])');

  test("prato mostra os sucos do mesmo restaurante", async ({ page }) => {
    const product = await db.product.findFirstOrThrow({
      where: {
        restaurant: { name: "Pizza Hut" },
        category: { name: { not: "Sucos" } },
      },
    });
    const juices = await db.product.findMany({
      where: {
        restaurantId: product.restaurantId,
        category: { name: "Sucos" },
      },
    });

    await page.goto(`/products/${product.id}`);

    await expect(page.getByRole("heading", { name: "Sucos" })).toBeVisible();
    await expect(productLinks(page)).toHaveCount(juices.length);
  });

  test("suco mostra outros produtos do restaurante, sem ele mesmo", async ({
    page,
  }) => {
    const juice = await db.product.findFirstOrThrow({
      where: { restaurant: { name: "Pizza Hut" }, category: { name: "Sucos" } },
      include: { restaurant: true },
    });

    await page.goto(`/products/${juice.id}`);

    await expect(
      page.getByRole("heading", { name: `Mais de ${juice.restaurant.name}` }),
    ).toBeVisible();
    await expect(productLinks(page)).toHaveCount(10);
    await expect(page.locator(`a[href="/products/${juice.id}"]`)).toHaveCount(
      0,
    );
  });
});

test("H1: ofertas recomendadas são regeneradas a cada 5 minutos", async ({
  page,
}) => {
  const response = await page.goto("/products/recommended");

  expect(response?.headers()["cache-control"]).toContain("s-maxage=300");
});

test("H2: % e _ na busca são procurados como texto", async ({ page }) => {
  for (const term of ["%", "_", "%Pizza%"]) {
    await page.goto(`/restaurants?search=${encodeURIComponent(term)}`);

    await expect(page.locator(restaurantCards)).toHaveCount(0);
    await expect(
      page.getByText("Nenhum restaurante encontrado."),
    ).toBeVisible();
  }

  await page.goto("/restaurants?search=Pizza%20Hut");
  await expect(page.locator(restaurantCards)).toHaveCount(1);
});
