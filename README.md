# Dhaka Grocery

An online grocery shop for Dhaka, built for customers who order from their phones, often on slow internet. They can find products fast and check out on one page.

Built with Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Zustand, zod and Vitest. Products and login come from [DummyJSON](https://dummyjson.com). Delivery slots, coupons and orders use our own small API.

## Screenshots

| Shop and cart | One-page checkout | A coupon drops the cart below ৳500 |
| --- | --- | --- |
| ![Shop with the cart bar](docs/screenshots/shop.webp) | ![Checkout page](docs/screenshots/checkout.webp) | ![Checkout asking for ৳2 more](docs/screenshots/coupon-below-minimum.webp) |

| The slot fills up during checkout | Order confirmation | My Orders |
| --- | --- | --- |
| ![Offer of the next free slot](docs/screenshots/slot-full.webp) | ![Confirmation page](docs/screenshots/confirmation.webp) | ![List of orders](docs/screenshots/my-orders.webp) |

## Setup

You need Node.js 22.12 or newer (built with Node 24) and an internet connection. No `.env` file is needed.

```bash
git clone https://github.com/The-BlackShadoww/Online-Grocery-Storefront.git
cd Online-Grocery-Storefront
npm install
npm run dev
```

Open http://localhost:3000.

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the development version |
| `npm run build`, then `npm start` | Builds and starts the production version. Use this one to try offline support |
| `npm test` | Runs the tests |
| `npm run typecheck` and `npm run lint` | Checks the types and the code style |

### Demo login

Tap **Use demo account** at checkout, or type username `emilys` and password `emilyspass`. This is DummyJSON's public test user.

Only DummyJSON's test users can log in, so your own email will not work and there is no sign-up. To try a second customer, use the username and password of any user from [DummyJSON's list](https://dummyjson.com/users).

### Coupons to try

| Code | What it does |
| --- | --- |
| `SAVE10` | 10% off products, up to ৳200 |
| `FLAT150` | ৳150 off when products reach ৳1,000 |
| `FREEDEL` | Free delivery |
| `WELCOME` | ৳100 off a customer's first order |

Orders are saved in `data/db.json`. Delete the `data` folder to start again, for example to use `WELCOME` a second time. This also puts the stock back, because products in saved orders count as sold.

## Our API

| Route | What it does |
| --- | --- |
| `GET /api/slots` | Slots for today and tomorrow, with the places left |
| `POST /api/coupons/validate` | Checks a coupon for a cart and returns the new totals |
| `POST /api/orders` | Checks the prices, coupon, stock and slot again, then places the order (login needed) |
| `GET /api/orders` | The logged-in customer's orders (login needed) |
| `POST /api/auth/login` and `POST /api/auth/logout` | Login through DummyJSON |

## Where things are

- `src/lib/pricing.ts`: every money rule (conversion, minimum, delivery fee, coupons)
- `src/lib/slots.ts`: every delivery slot rule
- `src/lib/checkout.ts`: the stock that is left, pricing a cart on the server, and who may use a coupon
- `src/lib/orders.ts`: the checks made when an order is placed
- `src/components/checkout`: the checkout page
- `public/sw.js`: what is kept on the phone for slow or no internet

## Decisions

### Assumptions

- **Prices:** $1 = ৳120, rounded to whole taka. DummyJSON's own discounts are ignored, so our coupons are the only discounts.
- **Delivery costs ৳60** below ৳1,500. An order of exactly ৳1,500 is delivered free.
- **Slots** are one hour long, from 9 AM, and the last one ends at 10 PM. Each takes 3 orders, for today and tomorrow. A slot must start at least 2 hours from now.
- **Payment** is cash on delivery only.
- **Quantity:** stock is the most you can add. DummyJSON's minimum order quantity is ignored, because it asks for amounts like 43 apples. DummyJSON never hears about our orders, so we take what we have sold off its stock number ourselves.
- **One coupon per order.**

### Key decisions and why

**Business rules**

- **The ৳500 minimum and free delivery both use the product total after the coupon,** before the delivery fee. It is what the customer really spends on products.
- **A coupon that drops the cart below ৳500 stays applied.** Checkout waits, says "Add ৳X more" and shows cheap items to add. Removing the coupon without asking would feel like a trick. The amount is exact: a 10% coupon grows as items are added, so the plain difference would not be enough.
- **A full slot is shown as "Full", not hidden.** If it fills up during checkout, everything typed stays, and one tap orders for the next free slot.
- **Slots always use Dhaka time,** whatever time zone the server or phone is set to. The slot tests run in three time zones to prove it.
- **The server never trusts prices from the browser.** It works out every total again. If the result differs from what the customer saw, it shows the new total instead of charging it.
- **The last piece goes to the first order that reaches the server.** Nothing is reserved while it is only in a cart. The stock is checked in the same queue that saves orders, so the second customer is told it is sold out.
- **Each checkout has an order key.** A double tap, or a retry after a lost connection, returns the same order instead of creating a second one.

**Fewer people leaving at checkout**

- **Login is only asked for at checkout,** and the cart is kept on the phone.
- **Everything is on one page,** with three fields to fill in. They are remembered for next time, and the earliest free slot is already chosen.
- **The minimum order and free delivery are shown from the start,** so the total is not a surprise at the end. The cart bar's big number is products only, because that is what the minimum counts, and delivery is shown as a separate amount.

**Slow mobile internet**

| What | How it is cached | Why |
| --- | --- | --- |
| Products | One hour on the server. The shop page is built in advance | They change rarely, and the first download already contains them |
| Shop page | On the phone. Used if the internet takes over 3 seconds or is off | Nobody looks at a blank page |
| Styles and scripts | On the phone, saved copy first | Their address changes when their content does |
| Photos | On the phone, saved copy first | They are the biggest downloads and rarely change. A replaced photo could show the old picture for a while |
| Slots, coupons and orders | Never | An old answer would be wrong |

- We ask DummyJSON only for the fields we show: about 4 KB instead of 36 KB.
- Photos are resized and sent as AVIF, which was about 60% smaller than WebP in the photos we compared. Photos further down load when you scroll near them.
- Loading placeholders are the same size as the real cards, so the page does not jump.
- Search runs on the phone, so it needs no internet.
- Delivery times start loading when Checkout is tapped, not after the page opens.

**Security**

- The DummyJSON token is kept in an httpOnly cookie, so scripts on the page cannot read it.
- Customers can only open their own orders.

**Simple tools**

- A JSON file is the database, so the project runs without extra setup. Orders are saved one at a time, so two people cannot take the last place in a slot or the last piece of a product. This works with one running server, so the project is meant to run locally. Hosts like Vercel do not keep files between requests.
- No UI component library and no web fonts, so there is less to download.

### Results

Measured on the production build, with the server on the same laptop. A hosted site would be somewhat slower.

- **Lighthouse (mobile):** 98 to 100 for performance, and 100 for accessibility, best practices and SEO, on the shop, login, checkout and order pages.
- **Chrome's Slow 4G with a 4x slower processor:** products appear after about 1.8 seconds on the first visit and 0.2 seconds on the second. Placing an order takes about 1.4 seconds.

### What I'd improve with more time

- Use a real database with transactions, so the shop can be hosted and run on several servers.
- Let customers cancel an order or change its slot, and show the delivery status.
- Add our own sign-up, for example with a phone number and a one-time code.
- Offer the shop in Bangla, with Bangla digits.
- Add mobile payment, such as bKash.
- Show sold-out products on the shop page straight away. It is built in advance for speed, so today the stock is corrected at checkout.
- Hold a slot for a few minutes while the customer checks out.
- Keep customers logged in with DummyJSON's refresh token, and limit repeated login attempts.
- Add automatic browser tests for the whole checkout.
