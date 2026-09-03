import assert from "node:assert/strict";
import { describe, it } from "node:test";

import sharp from "sharp";

import {
  preparaOutpaint,
  type OutpaintDirection,
} from "../src/lib/server/outpaint-image";

const WIDTH = 40;
const HEIGHT = 30;
const PIXELS = 32;

const decodeDataUrl = (value: string): Buffer => {
  const comma = value.indexOf(",");
  assert.ok(comma > 0, "data URL senza separatore");
  return Buffer.from(value.slice(comma + 1), "base64");
};

describe("preparazione dell'outpaint", () => {
  for (const direction of ["sinistra", "destra", "alto", "basso"] as const) {
    it(`allarga verso ${direction} e maschera soltanto il lato nuovo con la giuntura`, async () => {
      const source = await sharp({
        create: {
          width: WIDTH,
          height: HEIGHT,
          channels: 3,
          background: { r: 220, g: 40, b: 30 },
        },
      }).png().toBuffer();
      const result = await preparaOutpaint(
        `data:image/png;base64,${source.toString("base64")}`,
        direction as OutpaintDirection,
        PIXELS,
      );

      const horizontal = direction === "sinistra" || direction === "destra";
      assert.equal(result.width, WIDTH + (horizontal ? PIXELS : 0));
      assert.equal(result.height, HEIGHT + (horizontal ? 0 : PIXELS));
      const imageMeta = await sharp(decodeDataUrl(result.imageDataUrl)).metadata();
      assert.equal(imageMeta.width, result.width);
      assert.equal(imageMeta.height, result.height);

      const mask = await sharp(decodeDataUrl(result.maskDataUrl))
        .greyscale()
        .raw()
        .toBuffer({ resolveWithObject: true });
      const at = (x: number, y: number) => mask.data[y * mask.info.width + x];
      const farOriginal = {
        sinistra: [result.width - 1, Math.floor(result.height / 2)],
        destra: [0, Math.floor(result.height / 2)],
        alto: [Math.floor(result.width / 2), result.height - 1],
        basso: [Math.floor(result.width / 2), 0],
      }[direction];
      const extension = {
        sinistra: [0, Math.floor(result.height / 2)],
        destra: [result.width - 1, Math.floor(result.height / 2)],
        alto: [Math.floor(result.width / 2), 0],
        basso: [Math.floor(result.width / 2), result.height - 1],
      }[direction];
      assert.equal(at(extension[0], extension[1]), 255);
      assert.equal(at(farOriginal[0], farOriginal[1]), 0);
    });
  }
});
