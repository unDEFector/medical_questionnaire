import { describe, expect, it } from "vitest";
import { createQrLoginUrl, readQrLoginCredentials } from "./qrLogin";

describe("QR login URLs", () => {
  it.each([
    { public_id: "P-000001", password: "Patient#Test&123=%" },
    { public_id: "D-000001", password: "Doctor#Pass&123=%" },
  ])("round-trips credentials for $public_id", (credentials) => {
    const url = createQrLoginUrl("https://clinic.example", credentials);

    expect(new URL(url).pathname).toBe("/login");
    expect(readQrLoginCredentials(new URL(url).hash)).toEqual(credentials);
  });

  it.each(["#public_id=P-000001", "#password=secret", ""])(
    "rejects an incomplete QR login fragment",
    (hash) => {
      expect(readQrLoginCredentials(hash)).toBeNull();
    },
  );
});
