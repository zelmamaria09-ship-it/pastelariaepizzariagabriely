import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Cardápio Pastelaria e Pizzaria Gabriely" },
      { name: "description", content: "Cardápio da Pastelaria Gabriely com pedidos pelo WhatsApp." },
      { property: "og:title", content: "Cardápio Pastelaria e Pizzaria Gabriely" },
      { property: "og:description", content: "Cardápio da Pastelaria Gabriely com pedidos pelo WhatsApp." },
      { property: "og:type", content: "website" },
      { property: "og:image", content: "https://publique-esse-social-studio.lovable.app/__l5e/assets-v1/109f4a16-c24f-4e32-9ef0-a68fa3b74a96/logo-gabriely.png" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: "https://publique-esse-social-studio.lovable.app/__l5e/assets-v1/109f4a16-c24f-4e32-9ef0-a68fa3b74a96/logo-gabriely.png" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <iframe
      src={"/cardapio.html?v=" + Date.now()}
      title="Cardápio Pastelaria e Pizzaria Gabriely"
      className="fixed inset-0 h-full w-full border-0"
    />
  );
}
