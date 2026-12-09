const QR_PNG_SIZE = 768;

export type QrPngCopyResult = "copied" | "downloaded";

function renderSvgAsPng(svg: SVGSVGElement): Promise<Blob> {
  const serializedSvg = new XMLSerializer().serializeToString(svg);
  const svgBlob = new Blob([serializedSvg], { type: "image/svg+xml;charset=utf-8" });
  const svgUrl = URL.createObjectURL(svgBlob);

  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = QR_PNG_SIZE;
      canvas.height = QR_PNG_SIZE;
      const context = canvas.getContext("2d");
      if (!context) {
        URL.revokeObjectURL(svgUrl);
        reject(new Error("Canvas is not available"));
        return;
      }

      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, QR_PNG_SIZE, QR_PNG_SIZE);
      context.drawImage(image, 0, 0, QR_PNG_SIZE, QR_PNG_SIZE);
      canvas.toBlob((blob) => {
        URL.revokeObjectURL(svgUrl);
        if (blob) resolve(blob);
        else reject(new Error("Could not create PNG"));
      }, "image/png");
    };
    image.onerror = () => {
      URL.revokeObjectURL(svgUrl);
      reject(new Error("Could not render QR code"));
    };
    image.src = svgUrl;
  });
}

async function writePngToClipboard(png: Blob): Promise<boolean> {
  if (typeof ClipboardItem === "undefined" || !navigator.clipboard?.write) return false;

  try {
    await navigator.clipboard.write([new ClipboardItem({ "image/png": png })]);
    return true;
  } catch {
    return false;
  }
}

function downloadPng(png: Blob, publicId: string) {
  const url = URL.createObjectURL(png);
  const link = document.createElement("a");
  link.href = url;
  link.download = `qr-login-${publicId}.png`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

export async function copyQrCodeAsPng(
  svg: SVGSVGElement,
  publicId: string,
): Promise<QrPngCopyResult> {
  const png = await renderSvgAsPng(svg);
  if (await writePngToClipboard(png)) return "copied";

  downloadPng(png, publicId);
  return "downloaded";
}
