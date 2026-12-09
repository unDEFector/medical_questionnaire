import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { copyQrCodeAsPng } from "@/lib/qrCodePng";
import { CredentialsAccess } from "./CredentialsAccess";

vi.mock("@/lib/qrCodePng", () => ({ copyQrCodeAsPng: vi.fn() }));

const credentials = { public_id: "P-000001", password: "PatientPass123" };

describe("CredentialsAccess", () => {
  beforeEach(() => {
    vi.mocked(copyQrCodeAsPng).mockReset();
  });

  afterEach(cleanup);

  it("copies the login QR code as a PNG image", async () => {
    vi.mocked(copyQrCodeAsPng).mockResolvedValue("copied");
    const user = userEvent.setup();
    render(<CredentialsAccess credentials={credentials} />);

    await user.click(screen.getByRole("button", { name: "Скопировать QR-код (PNG)" }));

    expect(copyQrCodeAsPng).toHaveBeenCalledWith(
      screen.getByRole("img", { name: "QR-код для автоматического входа" }),
      credentials.public_id,
    );
    expect(screen.getByRole("button", { name: "QR-код скопирован" })).toBeEnabled();
  });

  it("reports when the QR code is downloaded instead of copied", async () => {
    vi.mocked(copyQrCodeAsPng).mockResolvedValue("downloaded");
    const user = userEvent.setup();
    render(<CredentialsAccess credentials={credentials} />);

    await user.click(screen.getByRole("button", { name: "Скопировать QR-код (PNG)" }));

    expect(screen.getByRole("button", { name: "QR-код скачан (PNG)" })).toBeEnabled();
    expect(screen.getByRole("status")).toHaveTextContent("PNG-файл скачан");
  });

  it("allows retrying after a PNG conversion error", async () => {
    vi.mocked(copyQrCodeAsPng).mockRejectedValue(new Error("Conversion failed"));
    const user = userEvent.setup();
    render(<CredentialsAccess credentials={credentials} />);

    await user.click(screen.getByRole("button", { name: "Скопировать QR-код (PNG)" }));

    expect(screen.getByRole("alert")).toHaveTextContent("Не удалось подготовить PNG");
    expect(screen.getByRole("button", { name: "Повторить копирование QR-кода" })).toBeEnabled();
  });
});
