// Signatures: what one may hold, which ones a post can use and starts with, and how the composer adds, swaps and
// removes one at the end of the text. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  MAX_SIGNATURE_NAME,
  MAX_SIGNATURE_TEXT,
  addSignature,
  cleanSignature,
  defaultSignature,
  endsWithSignature,
  overLimits,
  removeSignature,
  signatureIn,
  signaturesFor,
  swapSignature,
  type Signature,
} from "../src/lib/signatureRules";

const sig = (id: string, brand_id: string | null, text: string, is_default = false, name = id): Signature => ({ id, brand_id, name, text, is_default });

test("a signature is cleaned: name tidied, line breaks kept, spaces at the ends gone", () => {
  assert.deepEqual(cleanSignature({ name: "  Team   sign-off ", text: "\r\n  Thanks for reading   \r\nThe Crumb team \n\n" }), {
    name: "Team sign-off",
    text: "Thanks for reading\nThe Crumb team",
  });
  assert.throws(() => cleanSignature({ name: " ", text: "x" }), { message: "Name the signature" });
  assert.throws(() => cleanSignature({ name: "x".repeat(MAX_SIGNATURE_NAME + 1), text: "x" }), { message: "Names are up to 60 characters" });
  assert.throws(() => cleanSignature({ name: "A", text: " \n " }), { message: "Write the signature" });
  assert.throws(() => cleanSignature({ name: "A", text: "x".repeat(MAX_SIGNATURE_TEXT + 1) }), { message: "Signatures are up to 500 characters" });
  // Characters, not UTF-16 units: a full signature of letters outside the basic plane still fits.
  const wide = "𝔸".repeat(MAX_SIGNATURE_TEXT);
  assert.equal(cleanSignature({ name: "A", text: wide }).text, wide);
  assert.throws(() => cleanSignature({ name: 1, text: null }), { message: "Name the signature" });
});

test("a post can use its brand's signatures and the workspace's, the brand's first", () => {
  const all = [sig("w2", null, "W2", false, "Zed"), sig("b1", "brand-a", "B1", false, "Beta"), sig("other", "brand-b", "O"), sig("w1", null, "W1", false, "Alpha"), sig("b2", "brand-a", "B2", false, "Alpha")];
  assert.deepEqual(signaturesFor(all, "brand-a").map((s) => s.id), ["b2", "b1", "w1", "w2"]);
  assert.deepEqual(signaturesFor(all, null).map((s) => s.id), ["w1", "w2"]);
  assert.deepEqual(signaturesFor([], "brand-a"), []);
});

test("a new post starts with its brand's default, else the workspace's, else none", () => {
  const ws = sig("ws", null, "Workspace", true);
  const a = sig("a", "brand-a", "Brand A", true);
  const all = [ws, a, sig("a2", "brand-a", "Other A"), sig("b", "brand-b", "Brand B")];
  assert.equal(defaultSignature(all, "brand-a"), a);
  assert.equal(defaultSignature(all, "brand-b"), ws);
  assert.equal(defaultSignature(all, null), ws);
  assert.equal(defaultSignature([sig("x", "brand-a", "X")], "brand-a"), null);
  // Another brand's default is never used.
  assert.equal(defaultSignature([sig("b", "brand-b", "B", true)], "brand-a"), null);
});

test("a signature counts only on its own line at the end", () => {
  assert.equal(endsWithSignature("Hello\n\nThanks", "Thanks"), true);
  assert.equal(endsWithSignature("Hello\nThanks  \n", "Thanks"), true);
  assert.equal(endsWithSignature("Thanks", "Thanks"), true);
  assert.equal(endsWithSignature("Many Thanks", "Thanks"), false);
  assert.equal(endsWithSignature("Thanks\n\nmore", "Thanks"), false);
  assert.equal(endsWithSignature("Hello", ""), false);
});

test("the longest matching signature is the one the text has", () => {
  const short = sig("short", null, "thanks");
  const long = sig("long", null, "Many\nthanks");
  assert.equal(signatureIn("Hi\n\nMany\nthanks", [short, long]), long);
  assert.equal(signatureIn("Hi\n\nthanks", [short, long]), short);
  assert.equal(signatureIn("Hi", [short, long]), null);
});

test("adding puts a blank line before the signature", () => {
  assert.equal(addSignature("Hello", "Thanks"), "Hello\n\nThanks");
  assert.equal(addSignature("Hello\n\n  ", "Thanks"), "Hello\n\nThanks");
  assert.equal(addSignature("", "Thanks"), "\n\nThanks");
  // Already there: unchanged, never twice.
  assert.equal(addSignature("Hello\n\nThanks", "Thanks"), "Hello\n\nThanks");
  assert.equal(addSignature("Hello", ""), "Hello");
});

test("removing takes it off the end, and leaves text that no longer ends with it alone", () => {
  assert.equal(removeSignature("Hello\n\nThanks", "Thanks"), "Hello");
  assert.equal(removeSignature("\n\nThanks", "Thanks"), "");
  assert.equal(removeSignature("Hello\n\nThanks\n", "Thanks"), "Hello");
  assert.equal(removeSignature("Hello\n\nThanks, see you", "Thanks"), "Hello\n\nThanks, see you");
  // Add then remove gives back the text.
  assert.equal(removeSignature(addSignature("Hello", "A\nB"), "A\nB"), "Hello");
});

test("picking swaps the old signature for the new one, or None removes it", () => {
  const text = addSignature("Hello", "Old");
  assert.equal(swapSignature(text, "Old", "New"), "Hello\n\nNew");
  assert.equal(swapSignature(text, "Old", null), "Hello");
  assert.equal(swapSignature("Hello", null, "New"), "Hello\n\nNew");
  assert.equal(swapSignature("Hello", null, null), "Hello");
  // Picking the one it has changes nothing.
  assert.equal(swapSignature(text, "Old", "Old"), text);
  // The old one was edited away: the new one is added, the text is kept.
  assert.equal(swapSignature("Hello\n\nOld, edited", "Old", "New"), "Hello\n\nOld, edited\n\nNew");
  assert.equal(swapSignature("Hello\n\nOld, edited", "Old", null), "Hello\n\nOld, edited");
});

test("the default follows the post's brand while it is untouched", () => {
  // A new post opens with the workspace default, then a channel of brand A is picked.
  const start = swapSignature("", null, "Workspace");
  assert.equal(start, "\n\nWorkspace");
  assert.equal(swapSignature(start, "Workspace", "Brand A"), "\n\nBrand A");
  // Text written above the signature stays when it swaps.
  assert.equal(swapSignature("Big news\n\nWorkspace", "Workspace", "Brand A"), "Big news\n\nBrand A");
});

test("a signature counts toward each network's limit, in characters", () => {
  const X = 280;
  const LINKEDIN = 3000;
  const limits = [
    { id: "x", limit: X },
    { id: "linkedin", limit: LINKEDIN },
  ];
  const signOff = "Thanks, team";
  // Fits on its own, goes over X once the signature and its blank line are added.
  const body = "a".repeat(X - signOff.length);
  assert.deepEqual(overLimits(body, limits), []);
  assert.deepEqual(overLimits(addSignature(body, signOff), limits), ["x"]);
  // A character outside the basic plane counts once, like the composer's counter.
  assert.deepEqual(overLimits("𝔸".repeat(X), limits), []);
  assert.deepEqual(overLimits("𝔸".repeat(X + 1), limits), ["x"]);
});
