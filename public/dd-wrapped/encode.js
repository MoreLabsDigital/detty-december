import { GIFEncoder, quantize, applyPalette } from "./gifenc.js";
const writer = GIFEncoder();
let palette;
onmessage = ({ data: { pixels, width, height, last, local, delay } }) => {
  try {
    if (!palette || local)
      palette = quantize(pixels, 256, { format: "rgb565" });
    const indexed = applyPalette(pixels, palette, "rgb565");
    writer.writeFrame(indexed, width, height, { palette, repeat: 0, delay });
    if (last) {
      writer.finish();
      const bytes = writer.bytes();
      postMessage({ bytes }, [bytes.buffer]);
    } else postMessage({ next: true });
  } catch (e) {
    postMessage({ error: e.message });
  }
};
