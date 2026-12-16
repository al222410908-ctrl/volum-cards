import { QueryClient } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, RouterProvider } from "@tanstack/react-router";
import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import React from "react";

import { routeTree } from "@/routeTree.gen";

function renderRoute(initialPath: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const history = createMemoryHistory({ initialEntries: [initialPath] });
  const router = createRouter({
    routeTree,
    history,
    context: { queryClient },
  });

  return render(<RouterProvider router={router} />);
}

describe("App Route Integration & Error Boundary Prevention", () => {
  it("renders / without showing 'Esta página no cargó'", async () => {
    const { container } = renderRoute("/");
    await waitFor(() => {
      expect(screen.queryByText("Esta página no cargó")).toBeNull();
    });
    expect(container).toBeTruthy();
  });

  it("renders /card without showing 'Esta página no cargó'", async () => {
    const { container } = renderRoute("/card");
    await waitFor(() => {
      expect(screen.queryByText("Esta página no cargó")).toBeNull();
    });
    expect(container).toBeTruthy();
  });

  it("renders /pos without showing 'Esta página no cargó'", async () => {
    const { container } = renderRoute("/pos");
    await waitFor(() => {
      expect(screen.queryByText("Esta página no cargó")).toBeNull();
    });
    expect(container).toBeTruthy();
  });

  it("renders /login without showing 'Esta página no cargó'", async () => {
    const { container } = renderRoute("/login");
    await waitFor(() => {
      expect(screen.queryByText("Esta página no cargó")).toBeNull();
    });
    expect(container).toBeTruthy();
  });

  it("renders /admin/kit without showing 'Esta página no cargó'", async () => {
    const { container } = renderRoute("/admin/kit");
    await waitFor(() => {
      expect(screen.queryByText("Esta página no cargó")).toBeNull();
    });
    expect(container).toBeTruthy();
  });

  it("renders /admin/pases without showing 'Esta página no cargó'", async () => {
    const { container } = renderRoute("/admin/pases");
    await waitFor(() => {
      expect(screen.queryByText("Esta página no cargó")).toBeNull();
    });
    expect(container).toBeTruthy();
  });

  it("renders /admin/reglas without showing 'Esta página no cargó'", async () => {
    const { container } = renderRoute("/admin/reglas");
    await waitFor(() => {
      expect(screen.queryByText("Esta página no cargó")).toBeNull();
    });
    expect(container).toBeTruthy();
  });

  it("renders /admin/plan without showing 'Esta página no cargó'", async () => {
    const { container } = renderRoute("/admin/plan");
    await waitFor(() => {
      expect(screen.queryByText("Esta página no cargó")).toBeNull();
    });
    expect(container).toBeTruthy();
  });

  it("renders /terminos without showing 'Esta página no cargó'", async () => {
    const { container } = renderRoute("/terminos");
    await waitFor(() => {
      expect(screen.queryByText("Esta página no cargó")).toBeNull();
    });
    expect(container).toBeTruthy();
  });

  it("renders /privacidad without showing 'Esta página no cargó'", async () => {
    const { container } = renderRoute("/privacidad");
    await waitFor(() => {
      expect(screen.queryByText("Esta página no cargó")).toBeNull();
    });
    expect(container).toBeTruthy();
  });

  it("renders /cookies without showing 'Esta página no cargó'", async () => {
    const { container } = renderRoute("/cookies");
    await waitFor(() => {
      expect(screen.queryByText("Esta página no cargó")).toBeNull();
    });
    expect(container).toBeTruthy();
  });
});
