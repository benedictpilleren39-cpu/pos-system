export class Product {
  constructor(id, name, unitPrice, stock = 100, category = "General", icon = "🛒") {
    this.id = id;
    this.name = name;
    this.unitPrice = Number(unitPrice);
    this.stock = Number(stock);
    this.category = category;
    this.icon = icon;
  }

  isSoldOut() {
    return this.stock <= 0;
  }

  isLowStock() {
    return this.stock > 0 && this.stock <= 10;
  }

  deduct(quantity) {
    this.stock = Math.max(0, this.stock - quantity);
  }

  getStockLabel() {
    if (this.isSoldOut()) return "Sold out";
    if (this.isLowStock()) return `Only ${this.stock} left`;
    return `${this.stock} in stock`;
  }
}
