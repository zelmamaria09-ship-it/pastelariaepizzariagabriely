import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";

const html = readFileSync("public/cardapio.html", "utf8");
const dateStart = html.lastIndexOf("function orderDateKey(");
const dates = html.slice(dateStart, html.indexOf("function readOrdersArchive(", dateStart));
const textStart = html.lastIndexOf("function orderText(");
const text = html.slice(textStart, html.indexOf("/* histórico de pedidos */", textStart));

describe("Daily order numbering", () => {
  it("changes the Cuiaba date only at 04:00 UTC", () => {
    const key = (created_at: string) => runInNewContext(dates + "; orderDateKey(order)", { order: { created_at } });
    expect(key("2026-12-11T03:59:59Z")).toBe("2026-12-10");
    expect(key("2026-12-11T04:00:00Z")).toBe("2026-12-11");
  });
  it("uses the stored order date regardless of the device time zone", () => {
    expect(runInNewContext(dates + "; orderDateKey(order)", { order: { order_date: "2026-12-10", created_at: "2026-12-11T03:00:00Z" } })).toBe("2026-12-10");
  });
  it("includes the assigned daily number in the WhatsApp message", () => {
    const result = runInNewContext(text + "; orderText('Zelma','66999999999','','','Pix','',2,'')", {
      MODE: "retirada", deliveryOn: () => true, zoneSel: () => null, etaText: () => "",
      CART: [{ qty: 1, name: "Pastel de Carne", price: 13 }], brl: (n: number) => String(n), orderTotal: () => 13,
    });
    expect(result).toContain("*Pedido nº 2*");
    expect(result).toContain("1x Pastel de Carne = 13");
  });
});