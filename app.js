import { Product } from "./models/Product.js";
import { Cashier } from "./models/Cashier.js";
import { SalesTracker } from "./utils/SalesTracker.js";
import { LoginFrame } from "./ui/LoginFrame.js";
import { CheckoutFrame } from "./ui/CheckoutFrame.js";

const appContainer = document.getElementById("app");

// One shared tracker so the shift keeps its history even after logout/login.
const salesTracker = new SalesTracker();

const cashiers = [
  new Cashier("ID-101", "1234", "Maria Santos"),
  new Cashier("ID-102", "5678", "Juan Dela Cruz")
];

//                 id       name                    price  stock  category   icon
const products = [
  new Product("P-001", "Bottled Water (500ml)", 20.0, 60, "Drinks", "💧"),
  new Product("P-002", "Iced Coffee", 65.0, 40, "Drinks", "☕"),
  new Product("P-003", "Milk Tea", 75.0, 35, "Drinks", "🧋"),
  new Product("P-004", "Orange Juice", 45.0, 30, "Drinks", "🍊"),
  new Product("P-005", "Chicken Sandwich", 85.0, 25, "Food", "🥪"),
  new Product("P-006", "Cheeseburger", 99.0, 20, "Food", "🍔"),
  new Product("P-007", "Spaghetti", 70.0, 18, "Food", "🍝"),
  new Product("P-008", "Fried Rice Bowl", 80.0, 22, "Food", "🍚"),
  new Product("P-009", "Chocolate Muffin", 55.0, 30, "Snacks", "🧁"),
  new Product("P-010", "Potato Chips", 40.0, 50, "Snacks", "🍟"),
  new Product("P-011", "Chocolate Bar", 35.0, 45, "Snacks", "🍫"),
  new Product("P-012", "Butter Cookies", 30.0, 8, "Snacks", "🍪")
];

let currentCheckout = null;

function showLogin() {
  if (currentCheckout) {
    currentCheckout.destroy(); // stop the clock + keyboard shortcuts
    currentCheckout = null;
  }
  const loginFrame = new LoginFrame(appContainer, cashiers, (cashier) => {
    showCheckout(cashier);
  });
  loginFrame.render();
}

function showCheckout(cashier) {
  currentCheckout = new CheckoutFrame(
    appContainer,
    cashier,
    products,
    salesTracker,
    () => showLogin()
  );
  currentCheckout.render();
}

showLogin();
