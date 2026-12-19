import { SaleItem } from "../models/SaleItem.js";
import { ReceiptBuilder } from "../utils/ReceiptBuilder.js";
import { Toast } from "../utils/Toast.js";

const DISCOUNTS = [
  { value: "0", label: "None", text: "None (0%)" },
  { value: "0.10", label: "Student 10%", text: "Student (10%)" },
  { value: "0.20", label: "Senior/PWD 20%", text: "Senior Citizen / PWD (20%)" }
];

const QUICK_CASH = [100, 200, 500, 1000];

const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
const cents = (n) => Math.round(n * 100);
const peso = (n) => "₱" + ReceiptBuilder.money(n);
const esc = (s) => ReceiptBuilder.escapeHtml(s);

export class CheckoutFrame {
  constructor(container, cashier, products, salesTracker, onLogout) {
    this.container = container;
    this.cashier = cashier;
    this.products = products;
    this.salesTracker = salesTracker;
    this.onLogout = onLogout;

    this.category = "All";
    this.query = "";
    this.totals = this.computeTotals([], 0, "None");
    this.clockTimer = null;
    this.keyHandler = null;
  }

  /* ------------------------------------------------------------
     Small DOM helpers
  ------------------------------------------------------------ */
  q(selector) { return this.container.querySelector(selector); }
  qa(selector) { return this.container.querySelectorAll(selector); }

  /* ------------------------------------------------------------
     RENDER
  ------------------------------------------------------------ */
  render() {
    const categories = ["All", ...new Set(this.products.map((p) => p.category))];

    const pills = categories
      .map((c) => `<button type="button" class="pill${c === "All" ? " active" : ""}" data-cat="${esc(c)}">${esc(c)}</button>`)
      .join("");

    const cards = this.products.map((p, i) => this.productCardHTML(p, i)).join("");

    const discountOptions = DISCOUNTS.map(
      (d) => `<option value="${d.value}" data-label="${d.label}">${d.text}</option>`
    ).join("");

    const quickButtons = [
      `<button type="button" data-cash="exact">Exact</button>`,
      ...QUICK_CASH.map((n) => `<button type="button" data-cash="${n}">₱${n}</button>`)
    ].join("");

    this.container.innerHTML = `
      <div class="pos-shell">
        <header class="topbar">
          <div class="tb-left">
            <div class="logo-mark sm">P</div>
            <div>
              <div class="tb-title">POS</div>
              <div class="tb-sub">Checkout Dashboard</div>
            </div>
          </div>

          <div class="tb-center"><div class="clock"><span class="live"></span><span id="clockText"></span></div></div>

          <div class="tb-right">
            <div class="cashier-chip">
              <div class="avatar">${esc(this.cashier.getInitials())}</div>
              <div class="chip-name">${esc(this.cashier.getGreeting())}</div>
            </div>
            <button type="button" class="btn btn-ghost btn-sm" id="summaryBtn">📊 Shift Summary</button>
            <button type="button" class="btn btn-outline btn-sm" id="logoutBtn">Logout</button>
          </div>
        </header>

        <main class="pos-grid">
          <section class="catalog">
            <div class="catalog-head">
              <div>
                <h2>Products</h2>
                <p class="muted" id="catalogCount"></p>
              </div>
              <label class="search">
                <span>🔍</span>
                <input type="text" id="searchInput" placeholder="Search products…  (press /)" autocomplete="off" />
              </label>
            </div>

            <div class="pills" id="pills">${pills}</div>

            <div class="product-grid" id="productGrid">${cards}</div>
            <div class="empty" id="noResults" style="display:none;">No products match your search.</div>
          </section>

          <aside class="cart">
            <div class="cart-head">
              <div>
                <h2>Current Order</h2>
                <p class="muted" id="cartCount">0 items</p>
              </div>
              <button type="button" class="btn btn-ghost btn-sm" id="clearBtn">↺ Clear / New Customer</button>
            </div>

            <div class="cart-items" id="cartItems"></div>

            <div class="cart-footer">
              <div class="field">
                <label for="discountSelect">Discount</label>
                <div class="select-wrap">
                  <select id="discountSelect">${discountOptions}</select>
                </div>
              </div>

              <div class="totals">
                <div class="t-row"><span>Subtotal</span><span id="subtotalDisplay">₱0.00</span></div>
                <div class="t-row"><span id="discountLabel">Discount</span><span class="neg" id="discountDisplay">₱0.00</span></div>
                <div class="t-row net"><span>Net Total</span><span id="netTotalDisplay">₱0.00</span></div>
              </div>

              <div class="field">
                <label for="cashInput">Cash Tendered</label>
                <div class="money-input" id="cashWrap">
                  <span>₱</span>
                  <input type="number" id="cashInput" min="0" step="0.01" placeholder="0.00" inputmode="decimal" />
                </div>
                <div class="quick-cash" id="quickCash">${quickButtons}</div>
              </div>

              <div class="change-box" id="changeBox">
                <div>
                  <span>Change</span>
                  <small class="cash-hint" id="cashHint"></small>
                </div>
                <strong id="changeDisplay">₱0.00</strong>
              </div>

              <div class="btn-grid">
                <button type="button" class="btn btn-outline" id="computeBtn">Compute Total</button>
                <button type="button" class="btn btn-primary" id="completeBtn" title="Shortcut: Ctrl + Enter">✓ Complete Sale</button>
              </div>
            </div>
          </aside>
        </main>

        <div id="modalRoot"></div>
      </div>
    `;

    this.bindEvents();
    this.startClock();
    this.applyFilter();
    this.refresh();
  }

  productCardHTML(p, index) {
    const soldOut = p.isSoldOut();
    const stockClass = soldOut ? "out" : p.isLowStock() ? "low" : "";
    return `
      <article class="product-card${soldOut ? " soldout" : ""}" data-id="${esc(p.id)}" data-cat="${esc(p.category)}"
               data-name="${esc(p.name.toLowerCase())}" style="animation-delay:${Math.min(index * 30, 360)}ms">
        <label class="check" title="Select product">
          <input type="checkbox" class="prod-check" data-id="${esc(p.id)}" ${soldOut ? "disabled" : ""} />
          <span class="check-box"></span>
        </label>
        <div class="p-icon">${esc(p.icon)}</div>
        <div class="p-name">${esc(p.name)}</div>
        <div class="p-meta">
          <span class="p-cat">${esc(p.category)}</span>
          <span class="p-stock ${stockClass}">${esc(p.getStockLabel())}</span>
        </div>
        <div class="p-bottom">
          <div class="p-price">${peso(p.unitPrice)}</div>
          <div class="stepper">
            <button type="button" class="step-btn" data-id="${esc(p.id)}" data-step="-1" ${soldOut ? "disabled" : ""} aria-label="Decrease">−</button>
            <input type="number" class="prod-qty" data-id="${esc(p.id)}" min="1" step="1" max="${p.stock}" placeholder="0" ${soldOut ? "disabled" : ""} />
            <button type="button" class="step-btn" data-id="${esc(p.id)}" data-step="1" ${soldOut ? "disabled" : ""} aria-label="Increase">+</button>
          </div>
        </div>
      </article>`;
  }

  /* ------------------------------------------------------------
     EVENTS
  ------------------------------------------------------------ */
  bindEvents() {
    const grid = this.q("#productGrid");

    // Checkbox -> quantity
    grid.addEventListener("change", (e) => {
      const cb = e.target.closest(".prod-check");
      if (!cb) return;
      this.setSelected(cb.dataset.id, cb.checked);
      this.refresh();
    });

    // Quantity -> checkbox
    grid.addEventListener("input", (e) => {
      const input = e.target.closest(".prod-qty");
      if (!input) return;
      const value = Number(input.value);
      if (input.value.trim() !== "" && Number.isFinite(value) && value > 0) {
        const cb = this.q(`.prod-check[data-id="${input.dataset.id}"]`);
        cb.checked = true;
        cb.closest(".product-card").classList.add("selected");
      }
      this.refresh();
    });

    // + / - buttons and tapping a card
    grid.addEventListener("click", (e) => {
      const stepBtn = e.target.closest(".step-btn");
      if (stepBtn) {
        this.step(stepBtn.dataset.id, Number(stepBtn.dataset.step));
        return;
      }
      if (e.target.closest(".check") || e.target.closest(".stepper")) return;

      const card = e.target.closest(".product-card");
      if (card && !card.classList.contains("soldout")) {
        this.step(card.dataset.id, 1);
      }
    });

    // Search + category pills
    this.q("#searchInput").addEventListener("input", (e) => {
      this.query = e.target.value.trim().toLowerCase();
      this.applyFilter();
    });

    this.q("#pills").addEventListener("click", (e) => {
      const pill = e.target.closest(".pill");
      if (!pill) return;
      this.category = pill.dataset.cat;
      this.qa(".pill").forEach((p) => p.classList.toggle("active", p === pill));
      this.applyFilter();
    });

    // Cart: remove row
    this.q("#cartItems").addEventListener("click", (e) => {
      const btn = e.target.closest(".cr-remove");
      if (!btn) return;
      this.setSelected(btn.dataset.remove, false);
      this.refresh();
    });

    // Discount + cash
    this.q("#discountSelect").addEventListener("change", () => this.refresh());

    const cashInput = this.q("#cashInput");
    cashInput.addEventListener("input", () => {
      this.q("#cashWrap").classList.remove("error");
      this.updateChange();
    });
    cashInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        this.completeSale();
      }
    });

    this.q("#quickCash").addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-cash]");
      if (!btn) return;
      this.applyQuickCash(btn.dataset.cash);
    });

    // Main buttons
    this.q("#computeBtn").addEventListener("click", () => this.computeTotal());
    this.q("#completeBtn").addEventListener("click", () => this.completeSale());
    this.q("#clearBtn").addEventListener("click", () => this.clearForm(true));
    this.q("#summaryBtn").addEventListener("click", () => this.showShiftSummaryModal());
    this.q("#logoutBtn").addEventListener("click", () => {
      this.destroy();
      this.onLogout();
    });

    // Keyboard shortcuts
    this.keyHandler = (e) => {
      if (e.key === "Escape" && this.isModalOpen()) {
        this.closeModal();
        return;
      }
      if (this.isModalOpen()) return;

      const tag = (e.target.tagName || "").toLowerCase();
      const typing = tag === "input" || tag === "select" || tag === "textarea";

      if (e.key === "/" && !typing) {
        e.preventDefault();
        this.q("#searchInput").focus();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        this.completeSale();
      }
    };
    document.addEventListener("keydown", this.keyHandler);
  }

  destroy() {
    if (this.clockTimer) clearInterval(this.clockTimer);
    if (this.keyHandler) document.removeEventListener("keydown", this.keyHandler);
    this.clockTimer = null;
    this.keyHandler = null;
  }

  startClock() {
    const tick = () => {
      const el = this.q("#clockText");
      if (!el) return;
      el.textContent = new Date().toLocaleString("en-US", {
        weekday: "short", month: "short", day: "numeric",
        hour: "numeric", minute: "2-digit", second: "2-digit"
      });
    };
    tick();
    this.clockTimer = setInterval(tick, 1000);
  }

  /* ------------------------------------------------------------
     CATALOG: selection, stepper, filter, stock labels
  ------------------------------------------------------------ */
  setSelected(id, on, qtyValue) {
    const cb = this.q(`.prod-check[data-id="${id}"]`);
    const qty = this.q(`.prod-qty[data-id="${id}"]`);
    if (!cb || !qty) return;

    cb.checked = on;
    cb.closest(".product-card").classList.toggle("selected", on);

    if (on) {
      if (qtyValue !== undefined) {
        qty.value = String(qtyValue);
      } else if (qty.value.trim() === "" || Number(qty.value) <= 0) {
        qty.value = "1";
      }
    } else {
      qty.value = ""; // unchecked -> clear quantity so old values are never counted
      qty.classList.remove("invalid");
    }
  }

  step(id, delta) {
    const product = this.products.find((p) => p.id === id);
    const qty = this.q(`.prod-qty[data-id="${id}"]`);
    const current = parseInt(qty.value, 10);
    const base = Number.isFinite(current) && current > 0 ? current : 0;
    const next = base + delta;

    if (next <= 0) {
      this.setSelected(id, false);
    } else if (next > product.stock) {
      Toast.warn(`Only ${product.stock} "${product.name}" left in stock.`);
      this.setSelected(id, true, Math.max(base, 1));
    } else {
      this.setSelected(id, true, next);
    }
    this.refresh();
  }

  applyFilter() {
    let visible = 0;
    this.qa(".product-card").forEach((card) => {
      const matchCat = this.category === "All" || card.dataset.cat === this.category;
      const matchText = this.query === "" || card.dataset.name.includes(this.query);
      const show = matchCat && matchText;
      card.classList.toggle("is-hidden", !show);
      if (show) visible += 1;
    });

    this.q("#catalogCount").textContent = `${visible} product${visible === 1 ? "" : "s"} available`;
    this.q("#noResults").style.display = visible === 0 ? "block" : "none";
  }

  refreshStockLabels() {
    for (const p of this.products) {
      const card = this.q(`.product-card[data-id="${p.id}"]`);
      if (!card) continue;
      const badge = card.querySelector(".p-stock");
      badge.textContent = p.getStockLabel();
      badge.className = "p-stock " + (p.isSoldOut() ? "out" : p.isLowStock() ? "low" : "");
      card.classList.toggle("soldout", p.isSoldOut());
      card.querySelector(".prod-qty").max = String(p.stock);
      card.querySelectorAll("input, .step-btn").forEach((el) => (el.disabled = p.isSoldOut()));
    }
  }

  /* ------------------------------------------------------------
     VALIDATION + CALCULATION
  ------------------------------------------------------------ */
  parseQuantity(raw, product) {
    const text = String(raw).trim();
    if (text === "") {
      throw new Error(`Enter a quantity for "${product.name}".`);
    }
    const qty = Number(text);
    if (!Number.isFinite(qty)) {
      throw new Error(`Quantity for "${product.name}" must be a number.`);
    }
    if (!Number.isInteger(qty) || qty <= 0) {
      throw new Error(`Quantity for "${product.name}" must be a whole number greater than 0.`);
    }
    if (qty > product.stock) {
      throw new Error(`Only ${product.stock} "${product.name}" left in stock.`);
    }
    return qty;
  }

  // Quietly reads the checked products. Never shows alerts, so it is safe for live updates.
  readSelection() {
    const items = [];
    const problems = [];

    for (const cb of this.qa(".prod-check")) {
      if (!cb.checked) continue;

      const id = cb.dataset.id;
      const product = this.products.find((p) => p.id === id);
      const input = this.q(`.prod-qty[data-id="${id}"]`);

      try {
        const qty = this.parseQuantity(input.value, product);
        items.push(new SaleItem(product, qty));
      } catch (err) {
        problems.push({ product, input, message: err.message });
      }
    }
    return { items, problems };
  }

  // Strict version used by Compute Total / Complete Sale: alerts the cashier on any problem.
  getSelectedItems() {
    const { items, problems } = this.readSelection();

    if (problems.length > 0) {
      const first = problems[0];
      Toast.error(first.message);
      first.input.focus();
      first.input.select();
      return null;
    }

    if (items.length === 0) {
      Toast.warn("Please select at least one product before computing or checking out.");
      return null;
    }
    return items;
  }

  computeTotals(items, rate, label) {
    const subtotal = round2(items.reduce((sum, item) => sum + item.getLineTotal(), 0));
    const discountAmount = round2(subtotal * rate);
    const netTotal = round2(subtotal - discountAmount);
    return { items, subtotal, rate, discountAmount, discountLabel: label, netTotal };
  }

  getDiscount() {
    const select = this.q("#discountSelect");
    return {
      rate: Number(select.value),
      label: select.options[select.selectedIndex].dataset.label
    };
  }

  // Live refresh of cart list + totals (no alerts)
  refresh() {
    const { items, problems } = this.readSelection();

    this.qa(".prod-qty").forEach((i) => i.classList.remove("invalid"));
    problems.forEach((p) => p.input.classList.add("invalid"));

    this.renderCartList(items, problems);

    const { rate, label } = this.getDiscount();
    this.totals = this.computeTotals(items, rate, label);
    this.paintTotals(this.totals);
    this.updateChange();
  }

  paintTotals(t) {
    this.q("#subtotalDisplay").textContent = peso(t.subtotal);
    this.q("#discountDisplay").textContent = t.discountAmount > 0 ? "−" + peso(t.discountAmount) : peso(0);
    this.q("#discountLabel").textContent = t.rate > 0 ? `Discount (${t.discountLabel})` : "Discount";

    const net = this.q("#netTotalDisplay");
    const before = net.textContent;
    net.textContent = peso(t.netTotal);
    if (before !== net.textContent) this.bump(net);
  }

  bump(el) {
    el.classList.remove("bump");
    void el.offsetWidth;
    el.classList.add("bump");
  }

  renderCartList(items, problems) {
    const list = this.q("#cartItems");
    const totalQty = items.reduce((s, i) => s + i.quantity, 0);
    this.q("#cartCount").textContent = `${totalQty} item${totalQty === 1 ? "" : "s"} · ${items.length} product${items.length === 1 ? "" : "s"}`;

    if (items.length === 0 && problems.length === 0) {
      list.innerHTML = `
        <div class="cart-empty">
          <div class="big">🛒</div>
          <strong>Cart is empty</strong>
          <span>Tap a product to add it to the order</span>
        </div>`;
      return;
    }

    const goodRows = items.map(
      (item) => `
      <div class="cart-row">
        <div class="cr-icon">${esc(item.product.icon)}</div>
        <div class="cr-info">
          <div class="cr-name">${esc(item.product.name)}</div>
          <div class="cr-sub">${item.quantity} × ${peso(item.product.unitPrice)}</div>
        </div>
        <div class="cr-total">${peso(item.getLineTotal())}</div>
        <button type="button" class="cr-remove" data-remove="${esc(item.product.id)}" title="Remove">✕</button>
      </div>`
    );

    const badRows = problems.map(
      (p) => `
      <div class="cart-row problem">
        <div class="cr-icon">${esc(p.product.icon)}</div>
        <div class="cr-info">
          <div class="cr-name">${esc(p.product.name)}</div>
          <div class="cr-sub">${esc(p.message)}</div>
        </div>
        <button type="button" class="cr-remove" data-remove="${esc(p.product.id)}" title="Remove">✕</button>
      </div>`
    );

    list.innerHTML = [...goodRows, ...badRows].join("");
  }

  /* ------------------------------------------------------------
     CASH + CHANGE
  ------------------------------------------------------------ */
  applyQuickCash(kind) {
    const input = this.q("#cashInput");
    if (kind === "exact") {
      if (this.totals.netTotal <= 0) {
        Toast.info("Add items to the order first.");
        return;
      }
      input.value = this.totals.netTotal.toFixed(2);
    } else {
      input.value = Number(kind).toFixed(2);
    }
    this.q("#cashWrap").classList.remove("error");
    this.updateChange();
    input.focus();
  }

  updateChange() {
    const raw = this.q("#cashInput").value.trim();
    const hint = this.q("#cashHint");
    const display = this.q("#changeDisplay");
    const box = this.q("#changeBox");
    const net = this.totals.netTotal;

    hint.className = "cash-hint";
    box.classList.remove("ok", "short");
    display.textContent = peso(0);

    if (raw === "") {
      hint.textContent = net > 0 ? `Amount due: ${peso(net)}` : "";
      return;
    }

    const cash = Number(raw);
    if (!Number.isFinite(cash) || cash < 0) {
      hint.textContent = "Enter a valid, non-negative cash amount.";
      hint.classList.add("err");
      return;
    }
    if (net <= 0) {
      hint.textContent = "Add items to the order first.";
      return;
    }
    if (cents(cash) < cents(net)) {
      hint.textContent = `Short by ${peso(round2(net - cash))}`;
      hint.classList.add("err");
      box.classList.add("short");
      return;
    }

    display.textContent = peso(round2(cash - net));
    hint.textContent = "Cash is enough ✓";
    hint.classList.add("ok");
    box.classList.add("ok");
  }

  showCashError(message) {
    const wrap = this.q("#cashWrap");
    const hint = this.q("#cashHint");
    wrap.classList.remove("error");
    void wrap.offsetWidth;
    wrap.classList.add("error");
    hint.textContent = message;
    hint.className = "cash-hint err";
    Toast.error(message);
    this.q("#cashInput").focus();
  }

  /* ------------------------------------------------------------
     ACTIONS
  ------------------------------------------------------------ */
  computeTotal() {
    const items = this.getSelectedItems();
    if (!items) return;

    const { rate, label } = this.getDiscount();
    this.totals = this.computeTotals(items, rate, label);
    this.paintTotals(this.totals);
    this.bump(this.q("#netTotalDisplay"));
    this.updateChange();
    Toast.success(`Total computed: ${peso(this.totals.netTotal)}`);
  }

  completeSale() {
    // Always re-read the cart so the latest quantities and discount are used.
    const items = this.getSelectedItems();
    if (!items) return;

    const { rate, label } = this.getDiscount();
    const totals = this.computeTotals(items, rate, label);
    this.totals = totals;
    this.paintTotals(totals);

    // ---- validate cash (try...catch) ----
    const cashInput = this.q("#cashInput");
    let cash;
    try {
      const raw = cashInput.value.trim();
      if (raw === "") throw new Error("Please enter the cash tendered.");
      cash = Number(raw);
      if (!Number.isFinite(cash)) throw new Error("Cash tendered must be a valid number.");
      if (cash < 0) throw new Error("Cash tendered cannot be negative.");
    } catch (err) {
      this.showCashError(err.message);
      return;
    }

    if (cents(cash) < cents(totals.netTotal)) {
      const shortfall = (totals.netTotal - cash).toFixed(2);
      this.showCashError(`Insufficient cash. Shortfall: ₱${shortfall}`);
      return;
    }

    const change = round2(cash - totals.netTotal);
    const now = new Date();

    const sale = {
      receiptNo: this.salesTracker.generateReceiptNo(),
      dateTime: now.toLocaleString(),
      time: now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      cashierId: this.cashier.id,
      cashierName: this.cashier.displayName,
      items: totals.items,
      subtotal: totals.subtotal,
      discountAmount: totals.discountAmount,
      discountLabel: totals.discountLabel,
      netTotal: totals.netTotal,
      cashTendered: cash,
      change
    };

    // Update inventory and the shift log
    for (const item of sale.items) item.product.deduct(item.quantity);
    this.salesTracker.addSale(sale);

    const receiptText = ReceiptBuilder.formatReceipt(sale);

    this.clearForm(false);
    this.refreshStockLabels();
    this.showTransactionModal(sale, receiptText);
  }

  clearForm(announce) {
    this.qa(".prod-check").forEach((cb) => this.setSelected(cb.dataset.id, false));
    this.q("#discountSelect").value = "0";
    this.q("#cashInput").value = "";
    this.q("#cashWrap").classList.remove("error");
    this.refresh();
    if (announce) Toast.info("Order cleared. Ready for the next customer.");
  }

  /* ------------------------------------------------------------
     MODALS
  ------------------------------------------------------------ */
  isModalOpen() {
    return this.q("#modalRoot").childElementCount > 0;
  }

  openModal(innerHTML) {
    const root = this.q("#modalRoot");
    root.innerHTML = `<div class="modal-backdrop">${innerHTML}</div>`;
    const backdrop = root.firstElementChild;
    backdrop.addEventListener("mousedown", (e) => {
      if (e.target === backdrop) this.closeModal();
    });
    return backdrop;
  }

  closeModal() {
    this.q("#modalRoot").innerHTML = "";
  }

  showTransactionModal(sale, receiptText) {
    const backdrop = this.openModal(`
      <div class="modal" role="dialog" aria-modal="true" aria-label="Transaction complete">
        <div class="modal-center">
          <div class="success-badge">
            <svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>
          </div>
          <h3>Transaction Complete</h3>
          <p class="muted">Receipt ${esc(sale.receiptNo)} · ${esc(sale.discountLabel)} discount</p>
          <div class="change-due">
            <small>Change due</small>
            <strong>${peso(sale.change)}</strong>
          </div>
        </div>
        <div class="receipt-paper"><pre class="receipt-pre">${esc(receiptText)}</pre></div>
        <div class="btn-row">
          <button type="button" class="btn btn-primary" id="downloadTxtBtn">⬇ Download .txt Receipt</button>
          <button type="button" class="btn btn-outline" id="closeModalBtn">Next Customer</button>
        </div>
      </div>
    `);

    backdrop.querySelector("#downloadTxtBtn").addEventListener("click", () => {
      ReceiptBuilder.downloadTextFile(`${sale.receiptNo}.txt`, receiptText);
      Toast.success(`${sale.receiptNo}.txt downloaded`);
    });
    const closeBtn = backdrop.querySelector("#closeModalBtn");
    closeBtn.addEventListener("click", () => this.closeModal());
    closeBtn.focus();
  }

  showShiftSummaryModal() {
    const s = this.salesTracker.getShiftSummary();
    const recent = this.salesTracker.getRecent(8);

    const rows = recent
      .map(
        (sale) => `
        <tr>
          <td><strong>${esc(sale.receiptNo)}</strong></td>
          <td>${esc(sale.time || "")}</td>
          <td class="r">${sale.items.reduce((n, i) => n + i.quantity, 0)}</td>
          <td class="r">${peso(sale.discountAmount)}</td>
          <td class="r"><strong>${peso(sale.netTotal)}</strong></td>
        </tr>`
      )
      .join("");

    const table =
      recent.length === 0
        ? `<div class="tx-empty">No transactions yet. Complete a sale and it will show up here.</div>`
        : `<div class="tx-wrap"><table>
             <thead><tr><th>Receipt</th><th>Time</th><th class="r">Items</th><th class="r">Discount</th><th class="r">Net Total</th></tr></thead>
             <tbody>${rows}</tbody>
           </table></div>`;

    const top =
      s.totalReceipts === 0
        ? ""
        : `<div class="top-seller"><span>🏆 Best seller this shift</span><span><strong>${esc(s.topProduct)}</strong> · ${s.topQty} sold</span></div>`;

    const backdrop = this.openModal(`
      <div class="modal wide" role="dialog" aria-modal="true" aria-label="Shift summary">
        <div class="modal-head">
          <div>
            <h3>Shift Summary</h3>
            <p class="muted">${esc(this.cashier.getGreeting())}</p>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" id="closeSummaryX">✕</button>
        </div>

        <div class="kpi-grid">
          <div class="kpi"><small>Total Receipts Processed</small><strong>${s.totalReceipts}</strong></div>
          <div class="kpi"><small>Total Items Sold</small><strong>${s.totalItemsSold}</strong></div>
          <div class="kpi"><small>Total Discounts Given</small><strong>${peso(s.totalDiscounts)}</strong></div>
          <div class="kpi hero"><small>Gross Cash Collected</small><strong>${peso(s.grossCashCollected)}</strong></div>
        </div>

        ${top}

        <div class="tx-title">Recent transactions</div>
        ${table}

        <div class="btn-row">
          <button type="button" class="btn btn-primary" id="exportCsvBtn">⬇ Export CSV Log</button>
          <button type="button" class="btn btn-outline" id="closeSummaryBtn">Close</button>
        </div>
      </div>
    `);

    backdrop.querySelector("#exportCsvBtn").addEventListener("click", () => {
      if (this.salesTracker.exportCSV()) {
        Toast.success("shift-sales-log.csv downloaded");
      } else {
        Toast.warn("No transactions to export yet.");
      }
    });
    backdrop.querySelector("#closeSummaryBtn").addEventListener("click", () => this.closeModal());
    backdrop.querySelector("#closeSummaryX").addEventListener("click", () => this.closeModal());
  }
}
