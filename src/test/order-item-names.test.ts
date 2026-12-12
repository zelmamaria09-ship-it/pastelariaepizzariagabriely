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
      nowCuiaba: () => ({ day: 3, min: 15 * 60 }),
      brl: (v: number) => "R$" + v.toFixed(2),
      cartTotal: () => 24,
      feeNow: () => 5,
      orderTotal: () => 24,
      ...env,
    },
  ) as string;
}

function atCuiabaHour(hour: number, minute = 30) {
  return { nowCuiaba: () => ({ day: 3, min: hour * 60 + minute }) };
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

  it("sends the daily order number assigned by the database", () => {
    const text = message({ ...atCuiabaHour(15) });
    expect(text).toContain("*Pedido nº 3*");
  });

  it("opens with Boa tarde up to 17:59", () => {
    for (const at of [[14, 0], [17, 0], [17, 59]] as const) {
      const text = message({ ...atCuiabaHour(at[0], at[1]) });
      expect(text.startsWith("*Boa tarde!*")).toBe(true);
    }
  });

  it("opens with Boa noite from 18:00 on", () => {
    for (const at of [[18, 0], [20, 0], [22, 30]] as const) {
      const text = message({ ...atCuiabaHour(at[0], at[1]) });
      expect(text.startsWith("*Boa noite!*")).toBe(true);
    }
  });
});

const totalsStart = html.lastIndexOf("function totalsBlock(");
const totalsSource = html.slice(
  totalsStart,
  html.indexOf("function modeControl(", totalsStart),
);

function summary(mode: "retirada" | "entrega"): string[] {
  const nodes: any[] = [];
  const mk = () => {
    const node = {
      text: "",
      children: [] as any[],
      appendChild(child: any) {
        node.children.push(child);
        nodes.push(child);
        return child;
      },
    };
    nodes.push(node);
    return node;
  };
  runInNewContext(totalsSource + "; totalsBlock(root)", {
    el: (_tag: string, _cls: string | null, text?: string) => {
      const node = mk();
      node.text = text || "";
      return node;
    },
    root: mk(),
    MODE: mode,
    deliveryOn: () => true,
    feeNow: () => 5,
    orderTotal: () => 29,
    cartTotal: () => 24,
    brl: (v: number) => "R$" + v.toFixed(2),
  });
  return nodes.map((n) => n.text).filter(Boolean);
}

describe("On-screen order summary", () => {
  it("shows no subtotal row on pickup", () => {
    const texts = summary("retirada");
    expect(texts).not.toContain("Subtotal");
    expect(texts).toContain("Total");
    expect(texts).toContain("R$29.00");
  });

  it("keeps the delivery fee row without a subtotal row", () => {
    const texts = summary("entrega");
    expect(texts).not.toContain("Subtotal");
    expect(texts).toContain("Taxa de entrega");
    expect(texts).toContain("Total");
  });
});
const readyStart = html.lastIndexOf("function readyText(");
const readySource = html.slice(readyStart, html.indexOf("\n", readyStart));

describe("Order ready message", () => {
  const ready = (mode: string) => runInNewContext(readySource + "; readyText(m)", { m: mode });
  it("ends with buscar on pickup", () => expect(ready("retirada")).toBe("Seu Pedido está pronto para buscar"));
  it("says para entrega, aguarde on delivery", () => expect(ready("entrega")).toBe("Seu Pedido está pronto para entrega, aguarde!"));
});

describe("Item separator", () => {
  it("puts ---- between items only when there is more than one", () => {
    const two = message({ CART: [{ qty: 1, name: "A", price: 1 }, { qty: 1, name: "B", price: 2 }] });
    expect(two).toContain("1x A = R$1.00\n----\n1x B = R$2.00");
    expect(message()).not.toContain("----");
  });
});
