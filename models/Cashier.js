export class Cashier {
  constructor(id, pin, displayName) {
    this.id = id;
    this.pin = pin;
    this.displayName = displayName;
  }

  getGreeting() {
    return `Cashier: ${this.displayName} (${this.id})`;
  }

  getFirstName() {
    return this.displayName.split(" ")[0];
  }

  getInitials() {
    return this.displayName
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join("");
  }
}
