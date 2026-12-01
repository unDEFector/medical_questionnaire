import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { PasswordInput } from "./PasswordInput";

describe("PasswordInput", () => {
  afterEach(cleanup);

  it("shows and hides the entered password", async () => {
    const user = userEvent.setup();
    render(<PasswordInput aria-label="Пароль" defaultValue="secret-password" />);

    const input = screen.getByLabelText("Пароль");
    expect(input).toHaveAttribute("type", "password");

    await user.click(screen.getByRole("button", { name: "Показать пароль" }));
    expect(input).toHaveAttribute("type", "text");
    expect(input).toHaveValue("secret-password");

    await user.click(screen.getByRole("button", { name: "Скрыть пароль" }));
    expect(input).toHaveAttribute("type", "password");
    expect(input).toHaveValue("secret-password");
  });
});
