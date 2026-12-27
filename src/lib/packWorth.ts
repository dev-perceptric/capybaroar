import { modelOf } from "./genRules";

// What credits are worth, in the models people start with: an everyday picture and a 5-second video. Pure, so Billing
// and the chat say the same.

const start = { prompt: "", seconds: 5 } as const;
const PICTURE = modelOf("flux-2-pro")!.credits(start);
const VIDEO = modelOf("kling-3-pro")!.credits(start);

/** Rounded down to two figures: 833 is about 830. */
const about = (n: number) => {
  const step = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(n, 1))) - 1);
  return Math.floor(n / step) * step;
};

export const worth = (credits: number) => ({ pictures: about(credits / PICTURE), videos: about(credits / VIDEO) });
