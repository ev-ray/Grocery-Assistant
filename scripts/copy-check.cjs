/* eslint-disable @typescript-eslint/no-require-imports -- plain Node script, run outside the app build */
/*
 * Audits the app's user-facing copy (UI strings and recipe text) against
 * docs/WRITING.md. Two layers:
 *   1. House rules that always fail: em or en dashes, exclamation marks.
 *   2. The avoid-ai-writing detector (github.com/conorbronsdon/avoid-ai-writing),
 *      run in its general context. Its pattern findings fail the check;
 *      whole-document rhythm statistics are printed as notes, since repeated
 *      recipe-step and UI shapes are expected.
 * Usage: npm run copy:check
 */
const fs = require("fs");
const path = require("path");
const ts = require("typescript");
const { analyzeText } = require("avoid-ai-writing-detector");

const ROOT = path.join(__dirname, "..");
const SKIP_DIRS = /(^|\/)(preview|api|supabase)(\/|$)/;
const SKIP_FILES = /(affiliate|links|client)\.ts$|\.test\./;
const NON_COPY_ATTRS = new Set(["className", "href", "type", "id", "role", "inputMode", "rel", "target", "src", "key", "sizes", "style", "autoComplete", "enterKeyHint"]);
const STYLOMETRIC = new Set(["punct-distribution", "fnword-trigram-entropy", "uniformity", "cross-para-burstiness", "low-ttr"]);

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return SKIP_DIRS.test(path.relative(ROOT, p)) ? [] : walk(p);
    return /\.tsx?$/.test(e.name) && !SKIP_FILES.test(e.name) ? [p] : [];
  });
}

/** User-facing strings: JSX text plus string literals that read as words. */
function uiStrings() {
  const out = [];
  for (const file of walk(path.join(ROOT, "src"))) {
    const sf = ts.createSourceFile(file, fs.readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const visit = (n) => {
      let text = null;
      if (ts.isJsxText(n)) text = n.getText().replace(/\s+/g, " ").trim();
      else if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) || ts.isTemplateExpression(n)) {
        const p = n.parent;
        const attr = ts.isJsxAttribute(p) ? p : ts.isJsxExpression(p) && ts.isJsxAttribute(p.parent) ? p.parent : null;
        if (ts.isImportDeclaration(p) || (attr && NON_COPY_ATTRS.has(attr.name.getText()))) return;
        const raw = n.getText().slice(1, -1).replace(/\$\{[^}]*\}/g, "X");
        // Words with spaces, or a single capitalized word; skips class names, keys and CSS.
        if (/^use client$|\d+px|calc\(|var\(|^[a-z0-9_, -]+$/.test(raw)) return;
        if (/[A-Za-z]{2,}\s+[A-Za-z]|^[A-Z][a-z]+$/.test(raw)) text = raw;
      }
      if (text) out.push({ where: `${path.relative(ROOT, file)}:${sf.getLineAndCharacterOfPosition(n.getStart()).line + 1}`, text });
      ts.forEachChild(n, visit);
    };
    visit(sf);
  }
  return out;
}

function recipeStrings() {
  const recipes = JSON.parse(fs.readFileSync(path.join(ROOT, "data/recipes.json"), "utf8"));
  return recipes.flatMap((r) => [
    { where: `recipe ${r.id} title`, text: r.title },
    { where: `recipe ${r.id} subtitle`, text: r.subtitle },
    ...r.steps.flatMap((s, i) => [
      { where: `recipe ${r.id} step ${i + 1}`, text: s.title },
      { where: `recipe ${r.id} step ${i + 1}`, text: s.text },
    ]),
  ]);
}

let failed = false;
for (const [label, items] of [["UI copy", uiStrings()], ["Recipe text", recipeStrings()]]) {
  console.log(`\n${label}: ${items.length} strings`);
  for (const { where, text } of items) {
    if (/[\u2014\u2013]|--/.test(text)) { failed = true; console.log(`  FAIL dash        ${where}: ${text}`); }
    if (/!(?!=)/.test(text)) { failed = true; console.log(`  FAIL exclamation ${where}: ${text}`); }
  }
  const doc = items.map((i) => (/[.?!:…]$/.test(i.text) ? i.text : `${i.text}.`)).join("\n");
  const result = analyzeText(doc, { contextMode: "general" });
  for (const issue of result.issues) {
    const note = STYLOMETRIC.has(issue.type);
    if (!note) failed = true;
    console.log(`  ${note ? "note" : "FAIL"} ${issue.type}: ${issue.text ?? ""} ${issue.message ?? ""}`.trimEnd());
  }
  if (result.issues.length === 0) console.log("  detector: clean");
}
console.log(failed ? "\nCopy check failed. See docs/WRITING.md." : "\nCopy check passed.");
process.exit(failed ? 1 : 0);
