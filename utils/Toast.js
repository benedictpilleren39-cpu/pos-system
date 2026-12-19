// Small pop-up notifications (replaces ugly browser alert() boxes).
export class Toast {
  static show(message, type = "info", duration = 3200) {
    const root = document.getElementById("toastRoot");
    if (!root) return;

    const icons = { success: "✓", error: "!", warn: "!", info: "i" };

    const el = document.createElement("div");
    el.className = `toast toast-${type}`;
    el.setAttribute("role", "status");

    const icon = document.createElement("span");
    icon.className = "toast-icon";
    icon.textContent = icons[type] || "i";

    const text = document.createElement("span");
    text.className = "toast-msg";
    text.textContent = message;

    el.append(icon, text);

    // keep at most 3 toasts on screen
    while (root.children.length >= 3) root.firstElementChild.remove();
    root.appendChild(el);

    requestAnimationFrame(() => el.classList.add("show"));

    setTimeout(() => {
      el.classList.remove("show");
      setTimeout(() => el.remove(), 300);
    }, duration);
  }

  static success(message) { Toast.show(message, "success"); }
  static error(message, duration = 4500) { Toast.show(message, "error", duration); }
  static warn(message) { Toast.show(message, "warn", 3800); }
  static info(message) { Toast.show(message, "info"); }
}
