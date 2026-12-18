import { beforeEach, describe, expect, it } from "vitest";
import { useCart } from "./cart";

const lemon = { id: 31, title: "Lemon", price: 95, image: "lemon.webp", stock: 3 };
const quantityOf = (id: number) => useCart.getState().lines.find((line) => line.id === id)?.quantity;

describe("cart", () => {
  beforeEach(() => useCart.setState({ lines: [] }));

  it("adds a product once, then counts up", () => {
    useCart.getState().add(lemon);
    useCart.getState().add(lemon);
    expect(useCart.getState().lines).toHaveLength(1);
    expect(quantityOf(31)).toBe(2);
  });

  it("never goes above the stock", () => {
    for (let i = 0; i < 5; i++) useCart.getState().add(lemon);
    expect(quantityOf(31)).toBe(3);
    useCart.getState().setQuantity(31, 10);
    expect(quantityOf(31)).toBe(3);
  });

  it("removes the product when the quantity reaches 0", () => {
    useCart.getState().add(lemon);
    useCart.getState().setQuantity(31, 0);
    expect(useCart.getState().lines).toEqual([]);
  });

  it("updates prices and stock from the shop's newest list", () => {
    useCart.getState().add(lemon);
    useCart.getState().add(lemon);
    useCart.getState().sync([{ ...lemon, price: 99, stock: 1 }]);
    expect(useCart.getState().lines).toEqual([{ ...lemon, price: 99, stock: 1, quantity: 1 }]);
    useCart.getState().sync([]); // no longer sold
    expect(useCart.getState().lines).toEqual([]);
  });

  it("does not add a product that is out of stock", () => {
    useCart.getState().add({ ...lemon, stock: 0 });
    expect(useCart.getState().lines).toEqual([]);
  });
});
