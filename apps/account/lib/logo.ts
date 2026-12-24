// The backend checks all of this again and cleans SVG files before use.
const maxBytes = 2 * 1024 * 1024;
const minPixels = 256;

/** Why a file cannot be the logo, or null when it can. */
// TODO(copy): Figma only says "PNG or SVG, at least 256px."
export async function logoProblem(file: File) {
  if (!["image/png", "image/svg+xml"].includes(file.type)) {
    return "Pick a PNG or SVG file.";
  }
  if (file.size > maxBytes) return "Pick a file under 2 MB.";
  // An SVG can be drawn at any size.
  if (file.type === "image/svg+xml") return null;
  try {
    const { width, height } = await createImageBitmap(file);
    return Math.min(width, height) < minPixels
      ? `Pick an image that is at least ${minPixels}px on each side.`
      : null;
  } catch {
    return "That file couldn’t be opened. Try another one.";
  }
}

export const readAsDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("The file could not be read."));
    reader.readAsDataURL(file);
  });
