const RECEIPT_WIDTH = 40;

export class ReceiptBuilder {
  // 1234.5 -> "1,234.50"
  static money(amount) {
    return Number(amount).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }

  static escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  static formatReceipt(sale) {
    const W = RECEIPT_WIDTH;
    const money = ReceiptBuilder.money;
    const rule = (ch) => ch.repeat(W);
    const center = (text) => text.padStart(Math.floor((W + text.length) / 2)).padEnd(W);
    const row = (left, right) => left + right.padStart(Math.max(1, W - left.length));

    const lines = [
      rule("="),
      center("POS CHECKOUT"),
      center("Thank you for shopping with us!"),
      rule("="),
      `Receipt No : ${sale.receiptNo}`,
      `Date/Time  : ${sale.dateTime}`,
      `Cashier    : ${sale.cashierName} (${sale.cashierId})`,
      rule("-"),
      "ITEM".padEnd(24) + "QTY".padStart(3) + "AMOUNT".padStart(13),
      rule("-")
    ];

    for (const item of sale.items) {
      const name = item.product.name.slice(0, 23).padEnd(24);
      const qty = String(item.quantity).padStart(3);
      const amount = money(item.getLineTotal()).padStart(13);
      lines.push(`${name}${qty}${amount}`);
    }

    lines.push(rule("-"));
    lines.push(row("Subtotal", money(sale.subtotal)));
    lines.push(row(`Discount (${sale.discountLabel})`, "-" + money(sale.discountAmount)));
    lines.push(rule("-"));
    lines.push(row("NET TOTAL", money(sale.netTotal)));
    lines.push(row("Cash", money(sale.cashTendered)));
    lines.push(row("Change", money(sale.change)));
    lines.push(rule("="));
    lines.push(center("All amounts in Philippine Peso"));
    lines.push(center("Please keep this receipt"));

    return lines.join("\n");
  }

  static downloadTextFile(filename, content) {
    ReceiptBuilder.downloadFile(filename, content, "text/plain");
  }

  static downloadFile(filename, content, mime = "text/plain") {
    const blob = new Blob(["\uFEFF" + content], { type: `${mime};charset=utf-8` });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
