import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Cardápio Pastelaria Gabriely" },
      { name: "description", content: "Cardápio da Pastelaria Gabriely com pedidos pelo WhatsApp." },
      { property: "og:title", content: "Cardápio Pastelaria Gabriely" },
      { property: "og:description", content: "Cardápio da Pastelaria Gabriely com pedidos pelo WhatsApp." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <iframe
      src="/cardapio.html"
      title="Cardápio Pastelaria Gabriely"
      className="fixed inset-0 h-full w-full border-0"
    />
  );
}
