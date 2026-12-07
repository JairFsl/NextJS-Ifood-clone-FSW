import { expect, test } from "@playwright/test";
import { db } from "./support/db";

const ogImage = 'meta[property="og:image"]';

test("D3: home em pt-BR com título, descrição e imagem de compartilhamento", async ({
  page,
  request,
}) => {
  await page.goto("/");

  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
  await expect(page).toHaveTitle("FSW Food");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    /restaurantes/,
  );

  const imageUrl = await page.locator(ogImage).getAttribute("content");
  expect(imageUrl).toMatch(/^http:\/\/localhost:3100\/opengraph-image/);
  const image = await request.get(imageUrl!);
  expect(image.status()).toBe(200);
  expect(image.headers()["content-type"]).toBe("image/png");
});

test("D3: páginas têm título próprio", async ({ page }) => {
  const restaurant = await db.restaurant.findFirstOrThrow({
    where: { name: "Pizza Hut" },
  });
  const product = await db.product.findFirstOrThrow({
    where: { restaurantId: restaurant.id },
  });
  const category = await db.category.findFirstOrThrow({
    where: { name: "Pizzas" },
  });

  await page.goto(`/restaurants/${restaurant.id}`);
  await expect(page).toHaveTitle("Pizza Hut | FSW Food");
  await expect(page.locator(ogImage)).toHaveAttribute(
    "content",
    restaurant.imageUrl,
  );

  await page.goto(`/products/${product.id}`);
  await expect(page).toHaveTitle(`${product.name} - Pizza Hut | FSW Food`);

  await page.goto(`/categories/${category.id}/products`);
  await expect(page).toHaveTitle("Pizzas | FSW Food");

  await page.goto("/restaurants?search=Pizza");
  await expect(page).toHaveTitle('Busca por "Pizza" | FSW Food');

  await page.goto("/restaurants/recommended");
  await expect(page).toHaveTitle("Restaurantes Recomendados | FSW Food");
});
