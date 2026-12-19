# POS - Checkout System

## System Overview & Scope
Manual checkout calculations are slow and error-prone, and discounts are often applied inconsistently. **POS** is a modular JavaScript Object-Oriented Programming (OOP) web application that lets a cashier log in securely, build an order from a product catalog, apply discounts (Student 10%, Senior Citizen / PWD 20%), validate the cash tendered, print a receipt, and review an end-of-shift summary.

## Features
- **Secure login** - Cashier ID + PIN, Show/Hide PIN toggle, Enter-key submit, and a **3-attempt lockout**.
- **Product catalog** - 12 products with categories, live search, category filter, and stock tracking (low-stock and sold-out badges).
- **Synchronized selection** - checking a product sets its quantity to 1; unchecking clears it. Typing a quantity checks the product automatically. `+` / `-` buttons and tapping a card also work.
- **Live cart** - subtotal, discount and net total update instantly as the order changes.
- **Discounts** - None (0%), Student (10%), Senior Citizen / PWD (20%).
- **Validation (try...catch)** - empty, non-numeric, zero/negative, decimal and over-stock quantities; blank/invalid/negative cash; exact shortfall message, e.g. `Insufficient cash. Shortfall: ₱45.50`.
- **Receipts** - monospace receipt preview with `.txt` download.
- **Shift summary** - receipts processed, items sold, discounts given, gross cash collected, best seller, recent transactions, and `.csv` export.
- **Keyboard shortcuts** - `/` focus search, `Ctrl + Enter` complete sale, `Esc` close a window.

## Project Structure
```
pos-system/
├── index.html
├── style.css
├── app.js                 -> connects views, creates sample data
├── models/
│   ├── Product.js         -> product data + stock logic
│   ├── SaleItem.js        -> product + quantity, getLineTotal()
│   └── Cashier.js         -> login account, greeting, initials
├── ui/
│   ├── LoginFrame.js      -> login view
│   └── CheckoutFrame.js   -> checkout dashboard, modals
└── utils/
    ├── ReceiptBuilder.js  -> receipt text + file download
    ├── SalesTracker.js    -> sales log, shift summary, CSV
    └── Toast.js           -> pop-up notifications
```

## OOP Concepts Used
- **Encapsulation** - each class keeps its own data and behavior (`Product.deduct()`, `SaleItem.getLineTotal()`, `SalesTracker.getShiftSummary()`).
- **Abstraction** - the UI classes call simple methods and never touch the internals of the models.
- **Separation of concerns** - models (data), ui (views), utils (helpers).
- **Modules** - ES Modules (`import` / `export`).

## Demo Credentials
| Cashier ID | PIN  | Name           |
|------------|------|----------------|
| `ID-101`   | `1234` | Maria Santos   |
| `ID-102`   | `5678` | Juan Dela Cruz |

## How to Run
1. Open the `pos-system` folder in VS Code.
2. Right-click `index.html` -> **Open with Live Server** (ES modules need an HTTP server; double-clicking the file will not work).
3. Log in with a demo account and start selling.
