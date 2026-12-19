import { Toast } from "../utils/Toast.js";
import { ReceiptBuilder } from "../utils/ReceiptBuilder.js";

export class LoginFrame {
  constructor(container, cashiers, onLoginSuccess) {
    this.container = container;
    this.cashiers = cashiers;
    this.onLoginSuccess = onLoginSuccess;
    this.failedAttempts = 0;
    this.maxAttempts = 3;
    this.locked = false;
  }

  render() {
    const esc = ReceiptBuilder.escapeHtml;

    const demoChips = this.cashiers
      .map(
        (c) => `
        <button type="button" class="demo-chip" data-id="${esc(c.id)}" data-pin="${esc(c.pin)}">
          <span class="avatar sm">${esc(c.getInitials())}</span>
          <span><strong>${esc(c.displayName)}</strong><small>${esc(c.id)} · PIN ${esc(c.pin)}</small></span>
        </button>`
      )
      .join("");

    const dots = Array.from({ length: this.maxAttempts }, () => '<span class="dot"></span>').join("");

    this.container.innerHTML = `
      <div class="login-wrap">
        <section class="login-brand">
          <div class="orb orb-a"></div>
          <div class="orb orb-b"></div>

          <div class="brand-top">
            <div class="logo-mark">P</div>
            <span>POS</span>
          </div>

          <div class="brand-copy">
            <h1>Checkout that<br /><span class="grad">never slows down.</span></h1>
            <p>A fast, accurate point-of-sale system built with modular JavaScript OOP. Ring up sales, apply discounts, print receipts and close your shift in seconds.</p>
            <ul class="feature-list">
              <li><span class="tick">✓</span> Live cart with automatic discounts</li>
              <li><span class="tick">✓</span> Smart cash validation and change calculator</li>
              <li><span class="tick">✓</span> Downloadable receipts and shift CSV report</li>
            </ul>
          </div>

          <div class="brand-foot">Final Project · JavaScript Object-Oriented Programming</div>
        </section>

        <section class="login-panel">
          <form id="loginForm" class="login-card" novalidate autocomplete="off">
            <h2>Welcome back 👋</h2>
            <p class="sub">Sign in with your Cashier ID to start your shift.</p>

            <div class="field">
              <label for="cashierId">Cashier ID</label>
              <div class="input-wrap">
                <span class="ico">👤</span>
                <input type="text" id="cashierId" placeholder="e.g. ID-101" />
              </div>
            </div>

            <div class="field" style="margin-bottom:12px;">
              <label for="cashierPin">PIN / Password</label>
              <div class="input-wrap">
                <span class="ico">🔒</span>
                <input type="password" id="cashierPin" placeholder="Enter your PIN" />
              </div>
            </div>

            <label class="switch">
              <input type="checkbox" id="showPin" />
              <span class="slider"></span>
              <span class="switch-label">Show PIN</span>
            </label>

            <div class="attempts">
              <div class="dots" id="attemptDots">${dots}</div>
              <span id="attemptText">${this.maxAttempts} attempts remaining</span>
            </div>

            <div class="form-msg" id="formMsg" role="alert"></div>

            <button type="submit" class="btn btn-primary btn-lg btn-block" id="loginBtn">Login →</button>

            <div class="demo-box">
              <div class="demo-title">Demo accounts (click to fill)</div>
              <div class="demo-list">${demoChips}</div>
            </div>
          </form>
        </section>
      </div>
    `;

    this.card = this.container.querySelector("#loginForm");
    this.idInput = this.container.querySelector("#cashierId");
    this.pinInput = this.container.querySelector("#cashierPin");
    this.showPin = this.container.querySelector("#showPin");
    this.loginBtn = this.container.querySelector("#loginBtn");
    this.msg = this.container.querySelector("#formMsg");

    this.bindEvents();
    this.idInput.focus();
  }

  bindEvents() {
    // Show / hide PIN
    this.showPin.addEventListener("change", () => {
      this.pinInput.type = this.showPin.checked ? "text" : "password";
    });

    // Demo account chips just fill the form
    this.container.querySelectorAll(".demo-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        this.idInput.value = chip.dataset.id;
        this.pinInput.value = chip.dataset.pin;
        this.setMessage("", "");
        this.pinInput.focus();
      });
    });

    // Pressing Enter inside the form submits it (type="submit" button)
    this.card.addEventListener("submit", (e) => {
      e.preventDefault();
      this.attemptLogin();
    });
  }

  attemptLogin() {
    if (this.locked) {
      this.setMessage("Login is locked after 3 failed attempts. Refresh the page to try again.", "error");
      return;
    }

    const id = this.idInput.value.trim();
    const pin = this.pinInput.value.trim();

    if (id === "" || pin === "") {
      this.setMessage("Please enter both your Cashier ID and PIN.", "error");
      this.shake();
      return;
    }

    const matched = this.cashiers.find((c) => c.id.toLowerCase() === id.toLowerCase() && c.pin === pin);

    if (matched) {
      this.failedAttempts = 0;
      this.setMessage(`Welcome, ${matched.getFirstName()}! Loading your dashboard…`, "ok");
      Toast.success(`Signed in as ${matched.displayName}`);
      this.onLoginSuccess(matched);
      return;
    }

    this.failedAttempts += 1;
    this.updateAttempts();
    this.shake();

    if (this.failedAttempts >= this.maxAttempts) {
      this.lock();
    } else {
      const remaining = this.maxAttempts - this.failedAttempts;
      this.setMessage(`Invalid Cashier ID or PIN. Attempts remaining: ${remaining}`, "error");
      this.pinInput.value = "";
      this.pinInput.focus();
    }
  }

  lock() {
    this.locked = true;
    [this.idInput, this.pinInput, this.showPin, this.loginBtn].forEach((el) => (el.disabled = true));
    this.container.querySelectorAll(".demo-chip").forEach((chip) => (chip.disabled = true));
    this.loginBtn.textContent = "🔒 Login locked";
    this.card.classList.add("locked");
    this.setMessage("Security alert: 3 failed login attempts. The login form is now locked. Refresh the page to try again.", "error");
    Toast.error("3 failed login attempts. Login is now locked.", 6000);
  }

  updateAttempts() {
    const dots = this.container.querySelectorAll("#attemptDots .dot");
    dots.forEach((dot, i) => dot.classList.toggle("used", i < this.failedAttempts));

    const remaining = Math.max(0, this.maxAttempts - this.failedAttempts);
    this.container.querySelector("#attemptText").textContent =
      remaining === 0 ? "No attempts remaining" : `${remaining} attempt${remaining === 1 ? "" : "s"} remaining`;
  }

  setMessage(text, type) {
    this.msg.textContent = text;
    this.msg.className = "form-msg" + (text ? ` show ${type}` : "");
  }

  shake() {
    this.card.classList.remove("shake");
    void this.card.offsetWidth; // restart animation
    this.card.classList.add("shake");
  }
}
