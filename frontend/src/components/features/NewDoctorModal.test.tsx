import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "@/lib/api";
import { copyQrCodeAsPng } from "@/lib/qrCodePng";
import { NewDoctorModal } from "./NewDoctorModal";

vi.mock("@/lib/qrCodePng", () => ({ copyQrCodeAsPng: vi.fn() }));

vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return {
    ...actual,
    api: { ...actual.api, createDoctor: vi.fn() },
  };
});

describe("NewDoctorModal", () => {
  beforeAll(() => {
    HTMLDialogElement.prototype.showModal = function showModal() {
      this.setAttribute("open", "");
    };
    HTMLDialogElement.prototype.close = function close() {
      this.removeAttribute("open");
    };
  });

  beforeEach(() => {
    vi.mocked(api.createDoctor).mockReset();
    vi.mocked(copyQrCodeAsPng).mockReset();
    vi.mocked(copyQrCodeAsPng).mockResolvedValue("copied");
    vi.mocked(api.createDoctor).mockResolvedValue({
      id: "doctor-uuid",
      public_id: "D-000001",
      role: "doctor",
      created_at: "2026-12-09T00:00:00Z",
      patient_id: null,
    });
  });

  afterEach(cleanup);

  it("shows a login QR code and PNG copy button after creating a doctor", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const queryClient = new QueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <NewDoctorModal open onClose={onClose} />
      </QueryClientProvider>,
    );

    await user.type(screen.getByLabelText("ID врача"), "000001");
    await user.type(screen.getByLabelText("Начальный пароль"), "DoctorPass123");
    await user.click(screen.getByRole("button", { name: "Добавить врача" }));

    expect(
      await screen.findByRole("img", { name: "QR-код для автоматического входа" }),
    ).toBeVisible();
    expect(api.createDoctor).toHaveBeenCalledWith({
      public_id: "D-000001",
      password: "DoctorPass123",
    });
    expect(onClose).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Скопировать QR-код (PNG)" }));

    expect(copyQrCodeAsPng).toHaveBeenCalledWith(
      screen.getByRole("img", { name: "QR-код для автоматического входа" }),
      "D-000001",
    );
    expect(screen.getByRole("button", { name: "QR-код скопирован" })).toBeEnabled();

    await user.click(screen.getByRole("button", { name: "Готово" }));
    expect(onClose).toHaveBeenCalledOnce();
  });
});
