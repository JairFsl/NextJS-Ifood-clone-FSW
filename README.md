<h1 align="center">🍔 iFood Clone</h1>

<p align="center">
  Food delivery web app inspired by iFood: browse restaurants, add products to the cart, place orders and save favorites.<br/>
  Built with Next.js 14 (App Router), Prisma and PostgreSQL while following Full Stack Week (4th edition).
</p>

<p align="center">
  <a href="https://github.com/JairFsl/NextJS-Ifood-clone-FSW/actions/workflows/ci.yml"><img src="https://github.com/JairFsl/NextJS-Ifood-clone-FSW/actions/workflows/ci.yml/badge.svg" alt="CI"/></a>
</p>

<p align="center">
  <img src="docs/mobile-home.png" alt="Home" width="200"/>
  <img src="docs/mobile-restaurant.png" alt="Restaurant page" width="200"/>
  <img src="docs/mobile-cart.png" alt="Cart" width="200"/>
  <img src="docs/demo.gif" alt="Placing an order, from the home page to the order history" width="200"/>
</p>

## ✨ Features

- 🔐 **Sign-in** with Google, GitHub, a link sent by e-mail or e-mail and password (NextAuth with JWT sessions)
- 🔑 **Accounts with password**: sign-up with e-mail confirmation, password reset, optional two-step verification with a code sent by e-mail, and a temporary lock after repeated wrong passwords
- 🏪 **Restaurants and products**: home with categories, banners, recommended products and restaurants
- 🔎 **Search** restaurants by name
- 🛒 **Cart** saved in the browser: quantities, subtotal, per-product discounts, delivery fee and total
- ⚠️ **Single-restaurant cart**: asks before replacing a cart with products from another restaurant
- 📦 **Orders** created through Server Actions, with prices and totals always computed on the server
- 🔁 **Reorder**: add the items of a past order back to the cart in one click
- ⭐ **Reviews**: rate a restaurant after a delivered order; cards show the average rating
- ❤️ **Favorite restaurants** per user
- 🛠️ **Admin panel**: list every customer's orders and change their status
- 🔒 Orders, favorites, account and admin pages are only available to signed-in users (admin pages to admins)
- 📱 Responsive, mobile-first layout with Tailwind CSS and shadcn/ui
- ✅ Unit, component and end-to-end tests run in CI on every push and pull request

> The interface is in Brazilian Portuguese.

## 📸 Screenshots

| Home                                                        | Restaurant                                                                |
| ----------------------------------------------------------- | ------------------------------------------------------------------------- |
| <img src="docs/desktop-home.png" alt="Home on desktop"/>    | <img src="docs/desktop-restaurant.png" alt="Restaurant page on desktop"/> |
| **My account** (password and two-step verification)         | **Admin orders panel**                                                    |
| <img src="docs/desktop-account.png" alt="My account page"/> | <img src="docs/desktop-admin.png" alt="Admin orders panel"/>              |

<p align="center">
  <img src="docs/mobile-login.png" alt="Sign-in page on mobile" width="240"/>
</p>

## 🧱 Tech stack

| Layer        | Tools                                                                                                               |
| ------------ | ------------------------------------------------------------------------------------------------------------------- |
| Front end    | Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, shadcn/ui (Radix), lucide-react, react-hook-form + zod |
| Back end     | Next.js Server Actions, NextAuth v4, Brevo (transactional e-mail)                                                   |
| Database     | PostgreSQL + Prisma ORM (migrations and seed)                                                                       |
| Tests        | Vitest + Testing Library, Playwright                                                                                |
| Code quality | ESLint, Prettier, Husky + lint-staged, GitHub Actions                                                               |

## 🗂️ Data model

`User` · `Restaurant` · `Category` · `Product` · `Order` · `OrderProduct` · `FavoriteRestaurants` · `RestaurantReview` · `AuthToken`
(+ NextAuth tables `Account`, `Session`, `VerificationToken`)

Orders go through the statuses `CONFIRMED`, `PREPARING`, `DELIVERING`, `FINISHED` and `CANCELED`. Users have the role `USER` or `ADMIN`.

## ▶️ Running locally

**Requirements:** Node.js 18.17+, [pnpm](https://pnpm.io) (`corepack enable` picks the version pinned in `package.json`), a PostgreSQL database (the included `docker-compose.yml`, a local install or [Neon](https://neon.tech)) and a Google OAuth client ([how to create one](https://support.google.com/cloud/answer/6158849)).

```bash
git clone https://github.com/JairFsl/NextJS-Ifood-clone-FSW.git
cd NextJS-Ifood-clone-FSW
pnpm install
cp .env.example .env   # then fill in the values
docker compose up -d   # optional: PostgreSQL 16 on localhost:5432
```

| Variable                                    | Description                                                                                                                                      |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `DATABASE_URL`                              | PostgreSQL connection string                                                                                                                     |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google OAuth credentials (redirect URI: `http://localhost:3000/api/auth/callback/google`)                                                        |
| `NEXTAUTH_SECRET`                           | Any random string (e.g. `openssl rand -base64 32`)                                                                                               |
| `NEXTAUTH_URL`                              | `http://localhost:3000`                                                                                                                          |
| `GITHUB_ID` / `GITHUB_SECRET`               | Optional: GitHub sign-in                                                                                                                         |
| `BREVO_API_KEY` / `EMAIL_FROM`              | Optional: send account e-mails (sign-in link, confirmation, password reset, codes) through [Brevo](https://www.brevo.com) with a verified sender |
| `EMAIL_LINKS_IN_CONSOLE`                    | Development only: `"true"` prints those e-mails in the server console instead of sending them                                                    |

Create the tables, load the sample data and start the app:

```bash
pnpm prisma migrate dev
pnpm prisma db seed
pnpm dev
```

Open http://localhost:3000. To open the admin panel (`/admin/orders`), sign in once and run `pnpm admin:grant <your-email>`.

## 🧪 Tests

```bash
pnpm test       # unit and component tests (Vitest)
pnpm test:e2e   # end-to-end tests (Playwright)
```

The end-to-end suite creates its own `fsw_ifood_test` database on the same server, builds the app and serves it on port 3100, so it never touches the development data. It signs in a test user without Google, using a JWT session.

## 🔜 Next steps

- [ ] Deploy on Vercel with a Neon database

---

Made by [Jair Francisco](https://www.linkedin.com/in/jairfsl/)
