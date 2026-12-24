// The Hairline figures the app uses (@lucasmarkes/hairline, MIT). Only these are bundled, in a file of their own that
// loads when the first one shows.
import { basket, cabinet, dish, drawer, format, hub, keyboard, laptop, lockers, loupe, padlock, patch, phone, plot, plug, query, rail, relay, riffle, settle, sieve, slow, stack, terminal, terrain, vault } from "@lucasmarkes/hairline";

export const FIGURES = { basket, cabinet, dish, drawer, format, hub, keyboard, laptop, lockers, loupe, padlock, patch, phone, plot, plug, query, rail, relay, riffle, settle, sieve, slow, stack, terminal, terrain, vault };
export type FigureName = keyof typeof FIGURES;
