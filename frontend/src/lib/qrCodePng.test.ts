import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { copyQrCodeAsPng } from "./qrCodePng";

const NativeURL = globalThis.URL;
const pngBlob = new Blob(["png"], { type: "image/png" });
const drawImage = vi.fn();
const fillRect = vi.fn();
const write = vi.fn();
const createObjectURL = vi.fn(() => "blob:qr-code");
const revokeObjectURL = vi.fn();

class MockImage {
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;

  set src(_value: string) {
    this.onload?.();
  }
}

class MockClipboardItem {
  constructor(public data: Record<string, Blob>) {}
}

class MockURL extends NativeURL {
  static createObjectURL = createObjectURL;
  static revokeObjectURL = revokeObjectURL;
}

describe("QR code PNG export", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("Image", MockImage);
    vi.stubGlobal("URL", MockURL);
    vi.stubGlobal("ClipboardItem", MockClipboardItem);
    vi.stubGlobal("navigator", { clipboard: { write } });
    write.mockResolvedValue(undefined);
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
      fillStyle: "",
      fillRect,
      drawImage,
    } as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((callback) => {
      callback(pngBlob);
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("renders a PNG and writes it to the clipboard", async () => {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");

    await expect(copyQrCodeAsPng(svg, "P-000001")).resolves.toBe("copied");

    expect(fillRect).toHaveBeenCalledWith(0, 0, 768, 768);
    expect(drawImage).toHaveBeenCalledWith(expect.any(MockImage), 0, 0, 768, 768);
    expect(write).toHaveBeenCalledOnce();
    const clipboardItem = write.mock.calls[0][0][0] as MockClipboardItem;
    expect(clipboardItem.data["image/png"]).toBe(pngBlob);
  });

  it("downloads the PNG when clipboard image writing is unavailable", async () => {
    vi.useFakeTimers();
    write.mockRejectedValue(new Error("Clipboard denied"));
    let filename = "";
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function click(
      this: HTMLAnchorElement,
    ) {
      filename = this.download;
    });
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");

    await expect(copyQrCodeAsPng(svg, "D-000001")).resolves.toBe("downloaded");

    expect(filename).toBe("qr-login-D-000001.png");
    vi.runAllTimers();
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:qr-code");
  });
});
