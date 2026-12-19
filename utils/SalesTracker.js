import { ReceiptBuilder } from "./ReceiptBuilder.js";

export class SalesTracker {
  constructor() {
    this.sales = [];
    this.counter = 1;
  }

  generateReceiptNo() {
    const padded = String(this.counter).padStart(3, "0");
    this.counter += 1;
    return `RCP-${padded}`;
  }

  addSale(sale) {
    this.sales.push(sale);
  }

  getRecent(limit = 8) {
    return this.sales.slice(-limit).reverse();
  }

  getShiftSummary() {
    const totalReceipts = this.sales.length;
    let totalItemsSold = 0;
    let totalDiscounts = 0;
    let grossCashCollected = 0;
    const perProduct = new Map();

    for (const sale of this.sales) {
      for (const item of sale.items) {
        totalItemsSold += item.quantity;
        const name = item.product.name;
        perProduct.set(name, (perProduct.get(name) || 0) + item.quantity);
      }
      totalDiscounts += sale.discountAmount;
      grossCashCollected += sale.netTotal;
    }

    let topProduct = "-";
    let topQty = 0;
    for (const [name, qty] of perProduct) {
      if (qty > topQty) {
        topQty = qty;
        topProduct = name;
      }
    }

    return {
      totalReceipts,
      totalItemsSold,
      totalDiscounts,
      grossCashCollected,
      averageSale: totalReceipts > 0 ? grossCashCollected / totalReceipts : 0,
      topProduct,
      topQty
    };
  }

  buildCSV() {
    if (this.sales.length === 0) return null;

    const q = (text) => `"${String(text).replace(/"/g, '""')}"`;
    const header = "ReceiptNo,DateTime,Cashier,ItemsCount,Subtotal,Discount,DiscountType,NetTotal,Cash,Change";

    const rows = this.sales.map((s) => {
      const itemsCount = s.items.reduce((sum, i) => sum + i.quantity, 0);
      return [
        s.receiptNo,
        q(s.dateTime),
        q(s.cashierName),
        itemsCount,
        s.subtotal.toFixed(2),
        s.discountAmount.toFixed(2),
        q(s.discountLabel),
        s.netTotal.toFixed(2),
        s.cashTendered.toFixed(2),
        s.change.toFixed(2)
      ].join(",");
    });

    return [header, ...rows].join("\n");
  }

  // Returns true if a file was downloaded, false if there was nothing to export.
  exportCSV() {
    const csv = this.buildCSV();
    if (!csv) return false;
    ReceiptBuilder.downloadFile("shift-sales-log.csv", csv, "text/csv");
    return true;
  }
}
