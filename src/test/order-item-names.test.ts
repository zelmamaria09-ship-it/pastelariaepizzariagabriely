import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";

const html = readFileSync("public/cardapio.html", "utf8");
const start = html.lastIndexOf("function fullName(it)");
const end = html.indexOf("function lineKey(", start);
const source = html.slice(start, end);

function label(item: object, size = "", options = {}, other?: object): string {
  return runInNewContext(source + "; lineLabel(item, size, options)", {
    item, size, options, itemById: () => other,
  });
}

describe("Order item names", () => {
  it("identifies the abbreviated mixed pastel from the reported order", () => {
    expect(label({ name: "Carne com Queijo", cat: "pastel-misto" }))
      .toBe("Pastel de Carne com Queijo");
  });

  it("keeps complete pastel names without repeating the product type", () => {
    expect(label({ name: "Pastel de Carne", cat: "pastel-simples" })).toBe("Pastel de Carne");
    expect(label({ name: "Pastel de Catupiry", cat: "pastel-simples" })).toBe("Pastel de Catupiry");
  });

  it("uses the current administrator name rather than an obsolete full name", () => {
    expect(label({ name: "Frango com Queijo", full: "Carne com Queijo", cat: "pastel-misto" }))
      .toBe("Pastel de Frango com Queijo");
  });

  it("identifies abbreviated sweet pastels without renaming other foods", () => {
    expect(label({ name: "Banana com Canela", cat: "pastel-doce" })).toBe("Pastel de Banana com Canela");
    expect(label({ name: "Bolinha de Queijo", cat: "salgadinhos" })).toBe("Bolinha de Queijo");
  });

  it("preserves selected fillings and half-pizza sizes", () => {
    expect(label({ name: "Pastel Triplo", cat: "pastel-triplo" }, "", { pick: ["Carne", "Frango", "Queijo"] }))
      .toBe("Pastel Triplo: Carne, Frango, Queijo");
    expect(label({ name: "Pizza Calabresa", cat: "pizzas" }, "G", { half: "pz-frango" }, { name: "Pizza de Frango", cat: "pizzas" }))
      .toBe("½ Pizza Calabresa + ½ Pizza de Frango (grande)");
  });
});

const orderTextStart = html.lastIndexOf("function orderText(");
const orderTextSource = html.slice(
  orderTextStart,
  html.indexOf("/* histórico de pedidos */", orderTextStart),
);

function message(env: Record<string, unknown> = {}): string {
  return runInNewContext(
    orderTextSource + "; orderText('Zelma', '(66) 99697-5395', '', 'Rua A, 10', 'Pix', '', 3)",
    {
      MODE: "retirada",
      CART: [{ qty: 2, name: "Pastel de Carne com Queijo", price: 12 }],
      deliveryOn: () => true,
      zoneSel: () => null,
      etaText: () => "",
      seqPeek: () => 7,
      brl: (v: number) => "R$" + v.toFixed(2),
      cartTotal: () => 24,
      feeNow: () => 5,
      orderTotal: () => 24,
      ...env,
    },
  ) as string;
}

describe("Order message", () => {
  it("sends no subtotal line", () => {
    const text = message();
    expect(text).not.toMatch(/subtotal/i);
    expect(text).toContain("2x Pastel de Carne com Queijo = R$24.00");
    expect(text).toContain("*Total: R$24.00*");
  });

  it("still sends the delivery fee and the total on delivery orders", () => {
    const text = message({ MODE: "entrega", orderTotal: () => 29 });
    expect(text).not.toMatch(/subtotal/i);
    expect(text).toContain("Taxa de entrega: R$5.00");
    expect(text).toContain("*Total: R$29.00*");
  });
});