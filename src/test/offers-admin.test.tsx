import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { OwnCatalog } from "@/lib/own";
import { OffersPanel } from "@/components/admin/OffersPanel";
import { deleteOffer, saveOffer, defaultOffers } from "@/lib/offers";

const store = vi.hoisted(() => ({ catalog: { products: [], brands: [], categories: [] } as OwnCatalog, admin: true, writes: 0 }));
vi.mock("@/lib/own", () => ({
  readOwnCatalog: async () => structuredClone(store.catalog),
  updateOwnCatalog: async (change: (catalog: OwnCatalog) => OwnCatalog) => { store.writes++; store.catalog = change(structuredClone(store.catalog)); return store.catalog; },
}));
vi.mock("@/lib/supabase", () => ({ supabase: {
  auth: { getUser: async () => ({ data: { user: { id: "test-admin" } }, error: null }) },
  from: () => ({ select: () => ({ eq: async () => ({ data: [{ role: store.admin ? "admin" : "customer" }], error: null }) }) }),
} }));

const clients: QueryClient[] = [];
function openPanel() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  clients.push(client);
  return render(<QueryClientProvider client={client}><OffersPanel /></QueryClientProvider>);
}
beforeEach(() => { store.catalog = { products: [], brands: [], categories: [] }; store.admin = true; store.writes = 0; });
afterEach(() => { cleanup(); clients.splice(0).forEach((client) => client.clear()); vi.restoreAllMocks(); });

describe("admin offer management (isolated storage)", () => {
  it("creates a new offer and loads it again from the catalog", async () => {
    const panel = openPanel();
    fireEvent.click(await screen.findByRole("button", { name: "New offer" }));
    fireEvent.change(screen.getByLabelText("Offer title"), { target: { value: "Spring offer" } });
    fireEvent.change(screen.getByLabelText("Details (optional)"), { target: { value: "Contact us for details." } });
    fireEvent.click(screen.getByRole("button", { name: "Save offer" }));
    await waitFor(() => expect(store.catalog.offers?.map((offer) => offer.title)).toEqual(["Free shipping", "Spring offer"]));
    panel.unmount();
    openPanel();
    expect(await screen.findByRole("button", { name: "Edit Spring offer" })).toBeInTheDocument();
    expect(store.catalog.products).toEqual([]);
  });
  it("edits the shipping threshold and deactivates the offer", async () => {
    openPanel();
    fireEvent.click(await screen.findByRole("button", { name: "Edit Free shipping" }));
    expect(screen.getByLabelText("Minimum order (USD)")).toHaveValue(70);
    fireEvent.change(screen.getByLabelText("Minimum order (USD)"), { target: { value: "100" } });
    fireEvent.click(screen.getByLabelText("Active"));
    fireEvent.click(screen.getByRole("button", { name: "Save offer" }));
    await waitFor(() => expect(store.catalog.offers?.[0]).toMatchObject({ minimum: 100, active: false }));
    expect(await screen.findByText("Inactive · hidden from customers")).toBeInTheDocument();
  });
  it("deletes the default offer and keeps it deleted after reopening", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const panel = openPanel();
    fireEvent.click(await screen.findByRole("button", { name: "Delete Free shipping" }));
    await waitFor(() => expect(store.catalog.offers).toEqual([]));
    panel.unmount();
    openPanel();
    expect(await screen.findByText("No offers. Create one to show it to your customers.")).toBeInTheDocument();
    expect(screen.queryByText("Free shipping on orders $70+")).not.toBeInTheDocument();
  });
  it("rejects offer writes for a non-admin", async () => {
    store.admin = false;
    await expect(saveOffer(defaultOffers()[0]!)).rejects.toThrow("Admin access required.");
    await expect(deleteOffer("free-shipping-70")).rejects.toThrow("Admin access required.");
    expect(store.writes).toBe(0);
  });
});