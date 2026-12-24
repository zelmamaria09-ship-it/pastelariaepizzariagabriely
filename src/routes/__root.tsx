import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";

function NotFoundComponent() {
  const [customEnabled, setCustomEnabled] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/cardapio.html?config=" + Date.now(), { cache: "no-store" })
      .then((response) => {
        if (!response.ok) throw new Error("Não foi possível carregar as configurações.");
        return response.text();
      })
      .then((html) => {
        const doc = new DOMParser().parseFromString(html, "text/html");
        const state = doc.getElementById("menu-state")?.textContent;
        if (!state) return;
        const menu = JSON.parse(state);
        if (active && typeof menu?.store?.notFoundEnabled === "boolean") {
          setCustomEnabled(menu.store.notFoundEnabled);
        }
      })
      .catch(() => {
        // Mantém a página personalizada ativa se a configuração não puder ser consultada.
      });
    return () => { active = false; };
  }, []);

  if (!customEnabled) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-4">
        <div className="text-center">
          <h1 className="text-5xl font-bold text-foreground">404</h1>
          <p className="mt-3 text-muted-foreground">Página não encontrada.</p>
          <Link to="/" className="mt-5 inline-flex text-primary underline underline-offset-4">
            Voltar ao início
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#17120f] px-4 py-10 text-[#fff8ef]">
      <div className="w-full max-w-lg rounded-3xl border border-[#6d4936] bg-[#241a15] px-7 py-12 text-center shadow-2xl sm:px-12">
        <img
          src="/404-gabriely.svg"
          alt="Ilustração da Pastelaria Gabriely com uma pizza e o erro 404"
          className="mx-auto mb-5 block h-auto w-full max-w-md"
        />
        <p className="text-sm font-semibold uppercase tracking-[0.25em] text-[#f0b35b]">
          Pastelaria e Pizzaria Gabriely
        </p>
        <h1 className="mt-5 text-7xl font-black tracking-tight text-[#f0b35b]">404</h1>
        <h2 className="mt-3 text-2xl font-bold">Ops! Página não encontrada</h2>
        <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-[#d8c9bd]">
          O endereço que você tentou acessar não existe ou foi alterado. Volte ao cardápio para continuar seu pedido.
        </p>
        <Link
          to="/"
          className="mt-8 inline-flex items-center justify-center rounded-full bg-[#f0b35b] px-7 py-3 text-sm font-bold text-[#241a15] transition-colors hover:bg-[#ffd18b]"
        >
          Voltar ao cardápio
        </Link>
      </div>
    </main>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    // Replace these placeholders with the app's name and description when first building the app.
    // Each content route, / included, must still set its own head(). Never add og:image or
    // twitter:image here: every page without its own would inherit the root's preview image.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Pastelaria e Pizzaria Gabriely" },
      { name: "description", content: "Cardápio virtual da Pastelaria e Pizzaria Gabriely em Poxoréu, MT: pastéis, pizzas, caldos e salgados com pedido pelo WhatsApp." },
      { name: "author", content: "Pastelaria e Pizzaria Gabriely" },
      { property: "og:title", content: "Pastelaria e Pizzaria Gabriely" },
      { property: "og:description", content: "Cardápio virtual da Pastelaria e Pizzaria Gabriely em Poxoréu, MT: pastéis, pizzas, caldos e salgados com pedido pelo WhatsApp." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:site", content: "@Lovable" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", type: "image/png", href: "/favicon.png" },
      { rel: "apple-touch-icon", type: "image/png", href: "/favicon.png" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <Outlet />
    </QueryClientProvider>
  );
}
