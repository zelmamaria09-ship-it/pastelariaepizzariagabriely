import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";

const html = readFileSync("public/cardapio.html", "utf8");
const start = html.lastIndexOf("function orderIsSent(");
const source = html.slice(start, html.indexOf("function whatsappOrderLink(", start));

describe("Shared order status", () => {
  it("reads Finalizado from sent_at rather than the device", () => {
    const check = (order: object) => runInNewContext(source + "; orderIsSent(order)", { order });
    expect(check({ sent_at: null })).toBe(false);
    expect(check({ sent_at: "2026-12-10T10:00:00Z" })).toBe(true);
  });
  it("reads Pedido Recebido from received_at rather than the device", () => {
    const check = (order: object) => runInNewContext(source + "; orderIsReceived(order)", { order });
    expect(check({ received_at: null })).toBe(false);
    expect(check({ received_at: "2026-12-10T10:00:00Z" })).toBe(true);
  });
  it.each([ ["setOrderReceived", "received"], ["setOrderSent", "sent"] ])("saves %s by authenticated order ID", async (fn, status) => {
    let body: unknown;
    const result = await runInNewContext(source + `; ${fn}({id:'order-id'})`, {
      getTok: () => "test-token", DB_URL: "https://example.invalid", DB_KEY: "public-key",
      fetch: async (_url: string, options: { body: string }) => {
        body = JSON.parse(options.body);
        return { ok: true, json: async () => true };
      },
      loadOrders: () => {}, toast: () => {},
    });
    expect(result).toBe(true);
    expect(body).toEqual({ p_token: "test-token", p_order_id: "order-id", p_status: status });
  });
});