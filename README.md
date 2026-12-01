# OM PRINTS — E-commerce starter

A responsive React + Vite storefront and admin dashboard prototype based on the supplied OM PRINTS logo and the parsed OM PRINTS MDF Frames catalogue.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (normally http://localhost:5173).

## Demo access

- Admin email: `admin@omprints.in`
- Admin password: `OmPrints@123`
- Customer: use **Create an account** in the sign-in dialog.

Change the demo admin credentials before any deployment. Demo accounts, cart and order records are stored in browser localStorage; this is not secure production authentication or shared multi-user storage.

## Included in this prototype

- OM PRINTS branding, responsive storefront, category browsing, search and sort
- Product cards and product details, add-to-cart, quantity changes, wishlist toggle
- Multi-photo upload, ordering and local preview for custom gifts, personal notes and names. Wall frames, table frames, the LED photo frame, clocks, both mugs, bottles and keychains have approximate photo placement; other products show photos alongside the catalogue reference, not a product mockup. The first uploaded photo is reused when opening another product during the current visit. Some frame images are cropped or do not match their listings. Keychain previews use illustrative examples from a shared catalogue photograph; confirm the design and photo printing with the store.
- Customer registration/login and order history
- Checkout form and order request creation
- Admin overview and local CRUD for orders, customer accounts and manual payment records, plus a read-only catalogue, local order metrics and saved administration notes. Manual payment records do not charge, refund or verify transactions and do not update an order's payment status. Deleting an order requires removing its linked payment records first; deleting a customer preserves their order history.
- Product seed catalogue based on products/prices visible in the supplied OM PRINTS catalogue PDF

## Production work still required

This is a functional front-end prototype, not a production-ready commerce backend. Before taking real customer orders or money, implement:

1. Backend API (recommended: Node.js + Express/NestJS) and PostgreSQL/MySQL database with migrations.
2. Secure authentication (hashed passwords, sessions/JWT rotation, email/phone verification, password reset, rate limits, RBAC and audit logs). Never ship the demo admin credential.
3. Object storage (S3/Cloudinary) for customer photos, private upload URLs, file type/size validation, malware scanning, retention/deletion policy and access controls. In this demo photos are resized and stored in localStorage on the customer's device only; orders and photos are not sent to the store. Browser storage limits may prevent saving a bag or order. Do not use localStorage for production photos.
4. Razorpay integration: create orders server-side, verify checkout signature server-side, process signed webhooks idempotently, reconcile refunds and never trust browser payment status.
5. GST/invoice configuration, shipping rates, delivery PIN validation, order cancellation/returns/refunds and customer notifications.
6. Server-backed admin CRUD for products, variants, pricing, inventory, coupons, banners, production stages, dispatch, staff roles, reports and exports; migrate the local order, customer and manual-payment prototype to authenticated, authorized server APIs.
7. Privacy policy, terms, refund/shipping policy, consent, backups, monitoring, HTTPS, secrets management and security testing.

## Catalogue data note

The parsed OM PRINTS catalogue lists wall frames (WL), clocks (CL), table frames (TL), mugs/bottles, keychains and trophies. Product prices and sizes in the seed data reflect readable entries. Some catalogue entries have inconsistent/duplicated codes and should be confirmed by the store before publishing. The separately uploaded SCHOOL CATALOUGE PDF could not be read because its PDF structure appears damaged; it is not included in the product seed data.


## Product photography update

Product card imagery now uses high-resolution crops taken directly from the supplied OM PRINTS MDF Frames catalogue PDF (pages 2–13). Product IDs, dimensions and prices remain separate catalogue fields in the storefront; verify each product listing against the printed catalogue before publishing. Images are stored locally under `public/products/`.
