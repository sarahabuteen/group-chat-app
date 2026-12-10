// Getting a photo ready to send: checked, and resized in the browser,
// because free storage doesn't resize and a phone photo is far bigger than
// a conversation needs.

export const PHOTO_MAX_BYTES = 10 * 1024 * 1024;
export const PHOTO_LIMIT = "10 MB";
export const PHOTO_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
];
export const PHOTO_ALT_MAX = 300;
// The longest side a photo is sent at.
const MAX_SIDE = 2048;
const QUALITY = 0.85;

export type PreparedPhoto = { blob: Blob; width: number; height: number };

// Thrown with a message that can be shown as it is.
export class PhotoError extends Error {}

export async function preparePhoto(file: Blob): Promise<PreparedPhoto> {
  if (!PHOTO_TYPES.includes(file.type))
    throw new PhotoError(
      "That file isn't a photo we can show. Use a JPEG, PNG, WebP or GIF.",
    );
  if (file.size > PHOTO_MAX_BYTES)
    throw new PhotoError(
      `That photo is too big. Photos can be up to ${PHOTO_LIMIT}.`,
    );

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new PhotoError("That photo couldn't be opened. Try another one.");
  }
  const { width, height } = bitmap;
  const scale = Math.min(1, MAX_SIDE / Math.max(width, height));

  // Small enough already, or a GIF, which a canvas would freeze.
  if (scale === 1 || file.type === "image/gif") {
    bitmap.close();
    return { blob: file, width, height };
  }

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const context = canvas.getContext("2d");
  if (!context) {
    bitmap.close();
    return { blob: file, width, height };
  }
  // JPEG has no transparency: put white behind anything see-through.
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", QUALITY),
  );
  return blob
    ? { blob, width: canvas.width, height: canvas.height }
    : { blob: file, width, height };
}
