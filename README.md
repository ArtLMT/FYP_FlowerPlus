# FlowerPlus · Frontend

A flower shop built with Next.js 16, React 19, TypeScript and Tailwind CSS 4. Customers can pick a ready-made arrangement or build a bouquet and see the price change with each stem. Staff use the same app to review orders, manage the catalog and track inventory.

[Project walkthrough](https://artlmt.com/projects/flowerplus/) · [Spring Boot API](https://github.com/ArtLMT/FYP_FlowerPlus_Backend) · [Backend technical guides](https://github.com/ArtLMT/FYP_FlowerPlus_Backend/blob/main/docs/README.md)

## Run locally

Use Node.js 22 and npm. The full shop also needs the [backend setup](https://github.com/ArtLMT/FYP_FlowerPlus_Backend#run-the-local-shop), including JDK 25 and Docker Compose. The repositories can live in separate directories.

1. Start the backend with its development profile. Check that [the product API](http://localhost:8080/api/products?page=0&size=1) returns a JSON page.
2. In a separate terminal, install the locked dependencies and start Next.js.

   ```sh
   git clone https://github.com/ArtLMT/FYP_FlowerPlus.git
   cd FYP_FlowerPlus
   npm ci
   npm run dev
   ```

3. Open [the shop](http://localhost:3000/shop) and check the sample photos. Try [the bouquet builder](http://localhost:3000/custom). Add a flower and remove it to check the price.
4. Register at [Login](http://localhost:3000/login) and get the verification code from [Mailpit](http://localhost:8025). To explore [Admin](http://localhost:3000/admin), sign in with the account created by the backend.

**Local limits** — GHN staging credentials are needed for address lookup and delivery. Without them, browsing works but a new customer cannot finish checkout. Google sign-in and management chat require separate backend credentials. Online payments and refunds are simulated.

## Connect to a different backend

The default setup needs no frontend environment file. To change the API address, create `.env.local` at the root of this repository and restart Next.js. For a production build, set the values before running `npm run build`.

```dotenv
FLOWERPLUS_API_ORIGIN=http://localhost:8080
NEXT_PUBLIC_FLOWERPLUS_API_ORIGIN=http://localhost:8080
```

- `FLOWERPLUS_API_ORIGIN` is the backend origin reachable from the Next.js server. The [API client](src/lib/api/client.ts) uses it for server requests. [Next.js rewrites](next.config.ts) forward browser requests for `/api/*`, `/media/*`, `/oauth2/*` and `/login/oauth2/*`.
- `NEXT_PUBLIC_FLOWERPLUS_API_ORIGIN` sets the browser-visible origin for [Google sign-in](src/lib/services/auth.ts). For same-host OAuth through the proxy, use the public frontend origin and register its callback at `/login/oauth2/code/google`. Keep provider secrets in the backend.
- Use origins without trailing slashes. If the frontend port changes, update `FRONTEND_BASE_URL`, `OAUTH2_REDIRECT_URI` and `OAUTH2_FAILURE_REDIRECT_URI` on the backend.

## Frontend structure

The project uses the Next.js App Router. Folders under `src/app` define URLs and compose the page-level UI; the larger domain UI and state live under `src/features`.

```text
src/
├── app/                 Routes and page composition (URL → which screen)
│   ├── (storefront)/    Storefront home and shop (route group; no URL prefix)
│   ├── account/ admin/ login/ cart/ checkout/ payment/
│   └── layout.tsx       Root document, fonts, and shared providers
├── features/<domain>/   Screens for one domain
│   ├── hooks/           Screen state and actions (calls services, holds no markup)
│   └── *.tsx            Components that render what their hook gives them
├── components/
│   ├── layout/          Header, footer, navigation
│   └── ui/              Reusable visual building blocks (Button, Notice, ModalDialog…)
└── lib/
    ├── api/             api() fetch client, ApiError, shared error messages
    ├── services/        One file per backend domain: endpoints, types, error wording
    ├── hooks/           Generic hooks: useResource, useAsyncAction, useCountdown…
    ├── types.ts         Storefront display models shaped from API data
    └── utils.ts         Formatting helpers (VND, dates, waits)
```

### How the UI is organized

| Layer | Lives in | Does | Keep out of this layer |
| --- | --- | --- | --- |
| **Service** | `lib/services/*.ts` | Calls the backend through `api()`, owns the request/response types, turns every failure into an `ApiError` whose `message` (and `fieldErrors` for forms) is ready to show, and shapes responses for the UI (e.g. a cart line's `problem`, a product's `availability`). | Touch React state or markup. |
| **Hook** | `features/<domain>/hooks/*.ts` | Holds a screen's state, calls services, decides what happens after success or failure (reload a list, close a dialog, redirect). | Build error text or call `fetch`. |
| **UI** | `app/**/page.tsx`, `features/**/*.tsx` | Renders what the hook or service returns. | Call the backend, catch errors, or contain business rules. |

### How a backend request flows

1. A component calls an action from its hook (or a server component awaits a service directly).
2. The hook calls a typed function in `src/lib/services/<domain>.ts`.
3. The service calls `api()` from `src/lib/api`, passing the error wording for that call. In the browser the request stays same-origin (`/api/...`), and the rewrite in `next.config.ts` forwards it to `FLOWERPLUS_API_ORIGIN` (default `http://localhost:8080`).
4. On success the service returns typed, UI-ready data. On failure `api()` throws an `ApiError`: lookup is network → HTTP status → backend `errorCode` → fallback, and tables without their own fallback also use the shared Vietnamese messages in `lib/api/messages.ts`.
5. The hook stores the data or `error.message` / `error.fieldErrors`; the component renders it. The backend stays responsible for validation and business rules.

For example, on `/admin` the Materials screen is `features/admin/MaterialManager.tsx` (markup only), its state lives in `features/admin/hooks/use-material-manager.ts`, and every request and message comes from `lib/services/materials.ts`.

### Connected features

- `/admin` exposes role-specific sections. Staff and Admin manage Orders, Products, Sales, Vouchers, Categories, Arrangement types, Materials, Inventory and Stock transactions, with an Overview screen. Admin also has the sales report, Customer penalty review, Staff accounts and Address lookup. The management assistant panel calls the backend and requires a configured model provider.
- `/account/info` reads the signed-in profile and manages the account's own addresses. Customers can also inspect penalty standing/history. `/account/orders` lists orders; details support the permitted cancellation, custom-order proposal and online-payment actions. `/account/vouchers` lists usable vouchers through `services/vouchers.ts`.
- Login, registration, email verification/resend, forgot/reset password and the Staff set-up page (`/login/set-password`) use the Auth backend. Google sign-in is a link to the backend's OAuth flow and uses the configured redirect after authentication.
- Storefront product list/detail, sale showcase, custom builder (`/custom`), Cart, voucher preview and checkout use backend data. Standard checkout supports COD or simulated online payment; new custom requests use online payment. `/payment/[orderId]` is a simulator and moves no real money. Admin refund actions are simulated too.
- `/account/notifications` uses `services/notifications.ts` for paging, marking notices read and marking all read. The shared notification provider polls the unread count while watched by the UI; the bell and account menu expose this feature.

## Verify changes

```sh
npm run lint
node node_modules/typescript/bin/tsc --noEmit --incremental false
npm run build
npm run start
```

The [build script](package.json) uses Webpack. The layout loads Google fonts through [next/font](src/app/layout.tsx), so a clean build may need network access. Stop the dev server before starting the production server on the same port.

If products are missing, compare [the proxied API](http://localhost:3000/api/products) with [the backend response](http://localhost:8080/api/products). If only the images fail, check the media rewrite and the backend product image directory.
