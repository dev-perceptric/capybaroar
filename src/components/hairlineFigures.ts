// The Hairline figures the app uses (@lucasmarkes/hairline, MIT). Only these are bundled, in a file of their own that
// loads when the first one shows.
import { cabinet, hub, laptop, lockers, loupe, padlock, patch, phone, settle, slow, stack, terrain, vault } from "@lucasmarkes/hairline";

export const FIGURES = { cabinet, hub, laptop, lockers, loupe, padlock, patch, phone, settle, slow, stack, terrain, vault };
export type FigureName = keyof typeof FIGURES;
