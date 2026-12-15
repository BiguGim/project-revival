import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({ read: vi.fn(), write: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: () => ({
  select: () => ({ eq: () => ({ eq: () => ({ maybeSingle: db.read }) }) }),
  upsert: db.write,
}) } }));
import { NotasAluno } from "@/components/notas-aluno";

describe("grade year ownership", () => {
  it("cannot save the old year's grades while the newly selected year is loading or fails", async () => {
    let finish: ((value: unknown) => void) | undefined;
    db.read.mockResolvedValueOnce({ data: null, error: null }).mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(<QueryClientProvider client={client}><NotasAluno userId="owner" aluno={{ id: "student", nome: "Student" }} onFechar={() => {}} /></QueryClientProvider>);
    await waitFor(() => expect(screen.getByRole("button", { name: "Salvar notas" })).toBeEnabled());
    fireEvent.change(screen.getByRole("spinbutton", { name: "Ano" }), { target: { value: String(new Date().getFullYear() + 1) } });
    expect(screen.getByRole("button", { name: "Salvar notas" })).toBeDisabled();
    await act(async () => { finish?.({ data: null, error: new Error("read failed") }); });
    expect(screen.getByRole("button", { name: "Salvar notas" })).toBeDisabled();
    expect(db.write).not.toHaveBeenCalled();
    client.clear();
  });
});
