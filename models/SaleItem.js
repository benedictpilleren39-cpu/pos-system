export class SaleItem {
  constructor(product, quantity) {
    this.product = product;
    this.quantity = Number(quantity);
  }

  getLineTotal() {
    return Math.round(this.product.unitPrice * this.quantity * 100) / 100;
  }
}
