/** Turns an uploaded photo into a small WebP that still looks sharp on screen. */
import {
  ImageMagick,
  initializeImageMagick,
  MagickFormat,
  MagickGeometry,
} from "npm:@imagemagick/magick-wasm@0.0.30";

/** Longest side, in pixels. Sharp on large and high-density screens. */
export const MAX_SIDE = 1600;
/** WebP quality: visually the same as the original at a fraction of the size. */
export const QUALITY = 82;
/** Refused before decoding, to stay inside the function's memory and time. */
export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;
const MAX_PIXELS = 40_000_000;

const wasm = await Deno.readFile(
  new URL("magick.wasm", import.meta.resolve("npm:@imagemagick/magick-wasm@0.0.30")),
);
await initializeImageMagick(wasm);

/** JPEG, PNG or WebP, judged by the file's first bytes rather than its name. */
export function kindOf(bytes: Uint8Array): "jpeg" | "png" | "webp" | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpeg";
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "png";
  const text = (start: number, end: number) => String.fromCharCode(...bytes.slice(start, end));
  if (text(0, 4) === "RIFF" && text(8, 12) === "WEBP") return "webp";
  return null;
}

export interface Compressed {
  bytes: Uint8Array;
  width: number;
  height: number;
}

export function compress(input: Uint8Array): Compressed {
  return ImageMagick.read(input, (image) => {
    if (image.width * image.height > MAX_PIXELS) throw new Error("too_large");
    // Phones store rotation separately; this bakes it in before the data is removed.
    image.autoOrient();
    // Removes camera data, including GPS location, from the published photo.
    image.strip();
    if (image.width > MAX_SIDE || image.height > MAX_SIDE) {
      image.resize(new MagickGeometry(MAX_SIDE, MAX_SIDE));
    }
    image.quality = QUALITY;
    const width = image.width;
    const height = image.height;
    // The data belongs to the image library, so it is copied before returning.
    return image.write(MagickFormat.WebP, (data) => ({ bytes: data.slice(), width, height }));
  });
}
