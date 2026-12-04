import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAuthStore } from "@/store/useAuthStore";
import { DemoAuthGate } from "./DemoAuthGate";

const demoLogin = vi.hoisted(() => vi.fn());

vi.mock("@/lib/api", () => ({ api: { demoLogin } }));

function renderGate() {
  const queryClient = new QueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <DemoAuthGate>Кабинет врача</DemoAuthGate>
    </QueryClientProvider>,
  );
}

describe("DemoAuthGate", () => {
  beforeEach(() => {
    demoLogin.mockReset();
    useAuthStore.setState({ token: null, user: null });
  });

  afterEach(cleanup);

  it("signs in the demo doctor before showing the home page", async () => {
    demoLogin.mockResolvedValue({
      access_token: "demo-token",
      token_type: "bearer",
      expires_at: "2026-01-01T00:00:00Z",
      user: { public_id: "D-00001", role: "doctor", patient_id: null },
    });

    renderGate();

    expect(await screen.findByText("Кабинет врача")).toBeInTheDocument();
    expect(demoLogin).toHaveBeenCalledTimes(1);
    expect(useAuthStore.getState().token).toBe("demo-token");
  });

  it("keeps the existing demo doctor session", () => {
    useAuthStore.setState({
      token: "existing-token",
      user: { public_id: "D-00001", role: "doctor", patient_id: null },
    });

    renderGate();

    expect(screen.getByText("Кабинет врача")).toBeInTheDocument();
    expect(demoLogin).not.toHaveBeenCalled();
  });
});
