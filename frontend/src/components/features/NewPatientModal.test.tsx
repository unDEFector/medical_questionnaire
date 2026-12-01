import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "@/lib/api";
import { useAppStore } from "@/store/useAppStore";
import { NewPatientModal } from "./NewPatientModal";

vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return {
    ...actual,
    api: {
      ...actual.api,
      createPatient: vi.fn(),
      createAdminPatient: vi.fn(),
    },
  };
});

describe("NewPatientModal", () => {
  beforeAll(() => {
    HTMLDialogElement.prototype.showModal = function showModal() {
      this.setAttribute("open", "");
    };
    HTMLDialogElement.prototype.close = function close() {
      this.removeAttribute("open");
    };
  });

  beforeEach(() => {
    useAppStore.setState({ patientModalOpen: true });
    vi.mocked(api.createPatient).mockReset();
    vi.mocked(api.createPatient).mockImplementation(() => new Promise(() => undefined));
  });

  afterEach(cleanup);

  it("creates a patient with a quarter dose and normalizes leading zeroes in weight", async () => {
    const user = userEvent.setup();
    const queryClient = new QueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <NewPatientModal />
      </QueryClientProvider>,
    );

    const dose = screen.getByLabelText("Стартовая доза");
    const weight = screen.getByLabelText("Исходный вес, кг");
    expect(dose).toHaveValue(0.25);
    expect(dose).toHaveAttribute("step", "any");

    await user.clear(dose);
    await user.type(dose, "0.25");
    await user.clear(weight);
    await user.type(weight, "086");
    await user.tab();

    expect(weight).toHaveValue(86);
    await user.click(screen.getByRole("button", { name: "Создать ID и пароль" }));

    await waitFor(() => {
      expect(api.createPatient).toHaveBeenCalledWith({
        height_cm: 165,
        initial_weight_kg: 86,
        medication: "Семаглутид",
        first_dose_date: undefined,
        starting_dose: 0.25,
      });
    });
  });
});
