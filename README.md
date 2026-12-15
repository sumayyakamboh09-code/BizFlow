# BizFlow

BizFlow is a responsive multi-business management system built with React, Express, and SQLite.

## Run locally

Requirements: Node.js 20 or newer.

```powershell
npm install
npm run dev
```

Open `http://127.0.0.1:5173`.

The API runs at `http://127.0.0.1:3001`. Data persists in `data/bizflow.db`.

## Production build

```powershell
npm run build
npm start
```

Open `http://127.0.0.1:3001`.

## Test

Start the server first, then:

```powershell
npm test
```

## Project structure

- `src/` — React pages and styles
- `server/index.js` — REST API, authentication, authorization, transactions
- `server/database.js` — SQLite schema and database connection
- `data/` — persistent SQLite database
- `tests/` — API workflow tests

Products with sales or inventory history are archived when deleted so their historical records remain intact. Archived products can be restored from the Products page.

## Products and inventory

Product quantities in `products` are the canonical stock source used by Products, Inventory, and POS. Startup migrations add inventory and transaction metadata without resetting existing product quantities or transaction records.

POS sales, confirmed supplier receipts, stock adjustments, and supported sale or purchase returns update stock in database transactions and record stock movements with product/SKU snapshots, references, and before/after quantities. Stock cannot be adjusted or sold below zero. Supplier creation alone does not change stock. Products with transaction history are archived rather than permanently deleted.

The POS sales history supports partial item returns and sale cancellation; returned or cancelled units are restored to stock and recorded in the movement history. Inventory exports are Excel-compatible CSV files. Use **Print / Save PDF** to print a stock or history report to PDF from the browser.

## Technology choices

- **React + Vite**: lightweight, editable frontend
- **Express**: small open-source REST API
- **better-sqlite3**: local relational persistence with synchronous transactions
- **JWT + bcrypt**: protected sessions and password hashing

## Business categories

Category templates are defined in `src/App.jsx` under `categories`. Add a category by adding one object there and handling category-specific fields in the product form or a separate template configuration.

## Branding

Change the application name and colors in `src/App.jsx`, `src/styles.css`, `index.html`, and `public` assets when added. The sidebar mark is currently the `B` brand-mark component.

## Security

Set `JWT_SECRET` before production use. BizFlow also requires `X-Business-ID` for business-scoped API calls, and the server verifies ownership against the signed-in user.
