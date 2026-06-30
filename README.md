# DESIRE — E-commerce Admin

Next.js e-commerce project based on the DIMOCENTER admin stack. The **storefront is intentionally minimal** (placeholder homepage only); the full **admin panel** is included for managing the shop.

## Admin features

- Dashboard, analytics, orders, customers
- Products, categories, brands, attributes, testers
- Coupons, promotions, gift cards
- Homepage sections, pages, blogs, footer
- Settings, translations, email translations
- Reviews, notifications, subscribers, influencer applications
- Admin users

## Getting started

```bash
cp .env.example .env
# Edit DATABASE_URL, ADMIN_JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD

npm install
npm run db:push
npm run db:seed-admin

npm run dev
```

- Storefront: [http://localhost:3000](http://localhost:3000)
- Admin: [http://localhost:3000/admin](http://localhost:3000/admin)

Default admin credentials come from `.env` (`ADMIN_EMAIL` / `ADMIN_PASSWORD`) after `db:seed-admin`.

## Notes

- Copied from DIMOCENTER `v0-e-commerce-storefront-template` with a simplified public homepage.
- Legacy storefront routes still exist under `app/` for future use; replace them when the new design is ready.
- Requires MySQL (see `docker-compose.yml` for a local instance).
