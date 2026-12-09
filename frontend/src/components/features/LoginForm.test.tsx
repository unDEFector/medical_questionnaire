import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "@/lib/api";
import { createQrLoginUrl } from "@/lib/qrLogin";
import { useAuthStore } from "@/store/useAuthStore";
import { LoginForm } from "./LoginForm";

const { replace } = vi.hoisted(() => ({ replace: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
}));

vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return {
    ...actual,
    api: { ...actual.api, login: vi.fn() },
  };
});

describe("LoginForm QR authentication", () => {
  beforeEach(() => {
    window.history.replaceState(null, "", "/login");
    localStorage.clear();
    useAuthStore.setState({ token: null, user: null });
    replace.mockReset();
    vi.mocked(api.login).mockReset();
  });

  afterEach(cleanup);

  it.each([
    {
      credentials: { public_id: "P-000001", password: "Patient#Test&123=%" },
      role: "patient" as const,
      patientId: "patient-uuid",
    },
    {
      credentials: { public_id: "D-000001", password: "Doctor#Pass&123=%" },
      role: "doctor" as const,
      patientId: null,
    },
  ])("automatically signs in a $role from a QR URL", async ({ credentials, role, patientId }) => {
    const response = {
      access_token: `${role}-token`,
      token_type: "bearer" as const,
      expires_at: "2026-12-10T00:00:00Z",
      user: { public_id: credentials.public_id, role, patient_id: patientId },
    };
    vi.mocked(api.login).mockResolvedValue(response);
    window.history.replaceState(null, "", createQrLoginUrl(window.location.origin, credentials));
    const queryClient = new QueryClient();

    render(
      <QueryClientProvider client={queryClient}>
        <LoginForm />
      </QueryClientProvider>,
    );

    await waitFor(() => expect(api.login).toHaveBeenCalledExactlyOnceWith(credentials));
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/"));
    expect(useAuthStore.getState().token).toBe(response.access_token);
    expect(useAuthStore.getState().user).toEqual(response.user);
    expect(window.location.hash).toBe("");
  });
});
