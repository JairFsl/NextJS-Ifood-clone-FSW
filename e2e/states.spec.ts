import { expect, test } from "@playwright/test";
import { db, resetTestUserData } from "./support/db";
import { signedInState } from "./support/test_user";

test.describe("visitante", () => {
  test("D4: busca sem resultado explica que nada foi encontrado", async ({
    page,
  }) => {
    await page.goto("/restaurants?search=xyzabc");

    await expect(
      page.getByText("Nenhum restaurante encontrado."),
    ).toBeVisible();
  });

  test("D4: rota inexistente mostra a página de não encontrado", async ({
    page,
  }) => {
    const response = await page.goto("/pagina-que-nao-existe");

    expect(response?.status()).toBe(404);
    await expect(
      page.getByRole("heading", { name: "Página não encontrada" }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Voltar para o início" }).click();
    await expect(page).toHaveURL("/");
  });

  test("D4: restaurante inexistente mostra não encontrado, fora dos buscadores", async ({
    page,
  }) => {
    await page.goto("/restaurants/nao-existe");

    await expect(
      page.getByRole("heading", { name: "Página não encontrada" }),
    ).toBeVisible();
    await expect(
      page.locator('meta[name="robots"][content="noindex"]').first(),
    ).toBeAttached();
  });

  test("D4: falha do banco ao montar a página mostra a tela de erro", async ({
    page,
  }) => {
    const restaurant = await db.restaurant.findFirstOrThrow({
      where: { name: "Omni Pizza" },
    });
    await db.$executeRaw`ALTER TABLE "RestaurantReview" RENAME TO "RestaurantReview_offline"`;

    try {
      await page.goto(`/restaurants/${restaurant.id}`);

      await expect(
        page.getByRole("heading", { name: "Algo deu errado" }),
      ).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Tentar novamente" }),
      ).toBeVisible();
      await expect(
        page.getByRole("link", { name: "Voltar para o início" }),
      ).toHaveAttribute("href", "/");
    } finally {
      await db.$executeRaw`ALTER TABLE "RestaurantReview_offline" RENAME TO "RestaurantReview"`;
    }
  });
});

test.describe("logado", () => {
  test.use({ storageState: signedInState });
  test.beforeEach(resetTestUserData);

  test("D4: listas vazias de favoritos e pedidos mostram uma mensagem", async ({
    page,
  }) => {
    await page.goto("/favoriteRestaurants");
    await expect(
      page.getByText("Você ainda não favoritou nenhum restaurante."),
    ).toBeVisible();

    await page.goto("/orders");
    await expect(
      page.getByText("Você ainda não fez nenhum pedido."),
    ).toBeVisible();
  });
});
