// The figures the app and the homepage use: Hairline (@lucasmarkes/hairline, MIT) with square corners and stepped
// motion, plus three of our own (capybara, hours, blocks). They live in src/vendor/hairline. Only these are bundled, in
// a file of their own that loads when the first one shows.
import { basket, branches, cabinet, capybara, dish, drawer, format, hub, keyboard, laptop, lockers, loupe, padlock, patch, phone, plot, plug, query, rail, relay, riffle, settle, sieve, slow, stack, terminal, terrain, turntable, vault } from "@/vendor/hairline";

export const FIGURES = { basket, branches, cabinet, capybara, dish, drawer, format, hub, keyboard, laptop, lockers, loupe, padlock, patch, phone, plot, plug, query, rail, relay, riffle, settle, sieve, slow, stack, terminal, terrain, turntable, vault };
export type FigureName = keyof typeof FIGURES;
