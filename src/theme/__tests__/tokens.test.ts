import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

import { createAppTheme } from "../createAppTheme";
import { cssVarName, darkTokens, lightTokens, tokensToCssVars } from "../tokens";

const SRC = join(__dirname, "..", "..");

function sourceFiles(dir: string, exts: string[]): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === "__tests__" ? [] : sourceFiles(path, exts);
    return exts.some((ext) => name.endsWith(ext)) ? [path] : [];
  });
}

describe("design tokens", () => {
  it("defines the same tokens in both modes", () => {
    expect(Object.keys(lightTokens).sort()).toEqual(Object.keys(darkTokens).sort());
  });

  it("generates kebab-case CSS variables and skips undefined tokens", () => {
    expect(cssVarName("bgPanel")).toBe("--app-bg-panel");
    const vars = tokensToCssVars(lightTokens);
    expect(vars["--app-bg-panel"]).toBe(lightTokens.bgPanel);
    expect(vars).not.toHaveProperty("--app-chart-axis"); // undefined in light mode
  });

  it("exposes tokens on the MUI theme and maps primary hover", () => {
    const theme = createAppTheme("dark");
    expect(theme.custom).toEqual(darkTokens);
    expect(theme.palette.primary.dark).toBe(darkTokens.primaryHover);
  });

  // Most components are still plain JS, so a typo like `c.bgPannel` would
  // silently produce `undefined`. Check every token reference against the list.
  it("only references tokens that exist (c.<token> in components)", () => {
    const known = new Set(Object.keys(darkTokens));
    const unknown: string[] = [];
    for (const file of sourceFiles(SRC, [".js", ".jsx", ".ts", ".tsx"])) {
      const text = readFileSync(file, "utf8");
      if (!/(?:const|let) c = |custom: c/.test(text)) continue;
      for (const [, name] of text.matchAll(/\bc\.([a-zA-Z]+)\b/g)) {
        if (!known.has(name)) unknown.push(`${relative(SRC, file)}: c.${name}`);
      }
    }
    expect(unknown).toEqual([]);
  });

  it("only uses CSS variables that exist (var(--app-*) in stylesheets)", () => {
    const known = new Set(Object.keys(darkTokens).map(cssVarName));
    const unknown: string[] = [];
    for (const file of sourceFiles(SRC, [".css"])) {
      for (const [, name] of readFileSync(file, "utf8").matchAll(/var\((--app-[a-z0-9-]+)\)/g)) {
        if (!known.has(name)) unknown.push(`${relative(SRC, file)}: ${name}`);
      }
    }
    expect(unknown).toEqual([]);
  });
});
