export const EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};
/** The real type of an image, read from its first bytes. */
export const magic = (b: Uint8Array) =>
  b[0] === 0xff && b[1] === 0xd8
    ? "image/jpeg"
    : b[0] === 0x89 && b[1] === 0x50
      ? "image/png"
      : String.fromCharCode(...b.slice(8, 12)) === "WEBP"
        ? "image/webp"
        : /ftypavi/.test(String.fromCharCode(...b.slice(4, 12)))
          ? "image/avif"
          : null;
