// A database answer nobody checks turns a failed read into "nothing there" and a failed save into "done". Every query
// in src must look at its error, or go through must() or soft() (src/lib/must.ts). This fails on the ones that don't.
import { test } from "node:test";
import assert from "node:assert/strict";
import ts from "typescript";
import { readFileSync, readdirSync } from "node:fs";
import { DbError, must, said, soft } from "../src/lib/must";

const files = (readdirSync("src", { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f)).map((f) => `src/${f}`);

/** The start of a chain like `db.from("x").select()`: its first call's text. */
function root(e: ts.Expression): { base: ts.Expression; names: string[] } {
  const names: string[] = [];
  let x = e;
  for (;;) {
    if (ts.isCallExpression(x) && ts.isPropertyAccessExpression(x.expression)) {
      names.unshift(x.expression.name.text);
      x = x.expression.expression;
    } else if (ts.isPropertyAccessExpression(x)) x = x.expression;
    else return { base: x, names };
  }
}

function ignored(file: string, src: string): string[] {
  const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true, file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  // Variables holding a query that isn't sent yet: `let q = db.from(...)`.
  const queries = new Set<string>();
  const isQuery = (e: ts.Expression): boolean => {
    const { base, names } = root(e);
    if (names[0] === "storage" || base.getText(sf).endsWith(".storage")) return false;
    if (names.includes("from") || names.includes("rpc")) return !/^(Array|Buffer|Uint8Array|Object)$/.test(base.getText(sf)) && !e.getText(sf).includes(".storage") && !names.includes("then");
    return ts.isIdentifier(base) && queries.has(base.text) && !names.includes("then");
  };
  const collect = (n: ts.Node) => {
    if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.initializer && !ts.isAwaitExpression(n.initializer) && isQuery(n.initializer)) queries.add(n.name.text);
    ts.forEachChild(n, collect);
  };
  collect(sf);
  const out: string[] = [];
  const looks = (n: ts.Node): boolean => {
    let p = n.parent;
    while (ts.isParenthesizedExpression(p) || ts.isAsExpression(p) || ts.isConditionalExpression(p) || ts.isNonNullExpression(p)) p = p.parent;
    // rows (notifications.ts) throws on an error like must does.
    if (ts.isCallExpression(p)) return /^(must|soft|answered|rows)$/.test(p.expression.getText(sf).replace(/<.*>$/, ""));
    if (ts.isVariableDeclaration(p)) return ts.isObjectBindingPattern(p.name) ? p.name.elements.some((e) => (e.propertyName ?? e.name).getText(sf) === "error") : new RegExp(`\\b${p.name.getText(sf)}\\b[^;]*\\.error|must\\(${p.name.getText(sf)}\\)`).test(src);
    if (ts.isBinaryExpression(p)) return /\berror\b/.test(p.left.getText(sf)) || new RegExp(`\\b${p.left.getText(sf).replace(/\W/g, "")}\\b[^;]*\\.error`).test(src);
    // Handed on to a caller, who is checked where they use it.
    return ts.isReturnStatement(p) || ts.isArrowFunction(p);
  };
  const visit = (n: ts.Node) => {
    if (ts.isAwaitExpression(n) && isQuery(n.expression) && !looks(n)) out.push(`${file}:${sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1} ${n.getText(sf).replace(/\s+/g, " ").slice(0, 90)}`);
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return out;
}

test("no database answer goes unchecked", () => {
  assert.deepEqual(files.flatMap((f) => ignored(f, readFileSync(f, "utf8"))), []);
});

test("the check finds an unchecked answer", () => {
  assert.equal(ignored("a.ts", `const { data } = await adminClient().from("posts").select("id");`).length, 1);
  assert.equal(ignored("a.ts", `await db.from("posts").delete().eq("id", id);`).length, 1);
  assert.equal(ignored("a.ts", `let q = db.from("posts").select("id"); const { data } = await q.limit(1);`).length, 1);
  assert.equal(ignored("a.ts", `await db.rpc("x");`).length, 1);
  assert.equal(ignored("a.ts", `must(await db.from("posts").delete());`).length, 0);
  assert.equal(ignored("a.ts", `const { data, error } = await db.from("posts").select("id");`).length, 0);
});

test("must throws on a failure in plain words, and lets 'no such row' through", () => {
  const bad = { data: null, error: { message: "connection reset", code: "" } };
  assert.throws(() => must(bad), (e: Error) => e instanceof DbError && !/connection/.test(e.message));
  assert.equal(must({ data: null, error: { message: "0 rows", code: "PGRST116" } }).data, null);
  assert.equal(soft("x", bad), bad);
  assert.equal(said({ code: "P0001", message: "This post already went out" }).message, "This post already went out");
  assert.ok(said({ code: "57014", message: "timeout" }) instanceof DbError);
});
