import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { build } from "esbuild";
import { parse } from "yaml";
import { z } from "zod";
import { parseNodes } from "./src/settings.ts";
import { parsePolicy } from "./src/policy.ts";
import { mihomoPlan } from "./src/mihomo/plan.ts";
import { loonProfile } from "./src/loon/profile.ts";
import { parseLoonSources } from "./src/loon/rules.ts";
import { preview } from "./src/preview.ts";

z.config(z.locales.zhCN());
const text = (file: string) => readFileSync(file, "utf8");
const yaml = (source: string): unknown => parse(source, { merge: true, uniqueKeys: true });
function input<T>(file: string, read: (source: string) => T): T {
  try {
    return read(text(file));
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    const message = error instanceof z.ZodError ? z.prettifyError(error) : error.message;
    console.error(file + " 配置无效\n" + message);
    process.exit(1);
  }
}

const nodes = input("config/nodes.yaml", (v) => parseNodes(yaml(v)));
const policy = input("config/policy.yaml", (v) => parsePolicy(yaml(v), nodes.regions));
const sources = input("config/loon-sources.yaml", (v) => parseLoonSources(yaml(v)));
const plan = input("config/native/mihomo.yaml", (v) => mihomoPlan(yaml(v), policy, nodes.regions));
const profile = input("config/native/loon.lcf", (v) => loonProfile(v, nodes, policy, sources));
const license = text("data/UNICODE-LICENSE.txt").trim();
const json = (value: unknown) => JSON.stringify(value, null, 2);

async function script(entry: string, header: string, footer: string) {
  const bundle = await build({
    entryPoints: [entry],
    platform: "neutral",
    bundle: true,
    write: false,
    metafile: true,
    format: "iife",
    globalName: "ProxyConfig",
    target: "es2020",
    charset: "utf8",
    legalComments: "eof",
  });
  if (
    Object.keys(bundle.metafile.inputs).some(
      (path) => !path.startsWith("src/") && !path.startsWith("data/"),
    )
  )
    throw new Error(entry + " 意外依赖了构建工具");
  const code = bundle.outputFiles[0]?.text;
  if (!code) throw new Error("脚本未生成 " + entry);
  return [header, code, footer, "/*!\n" + license + "\n*/\n"].join("\n\n");
}

const args = 'typeof $arguments === "undefined" ? {} : $arguments';
const rename = await script(
  "src/rename.ts",
  [
    "// Sub-Store · 在组合订阅的最后添加一次脚本操作。可在链接后加 #fields=region,role,number,source,vendor,tier,multiplier,manual&sep=_",
    "// vendor 和 tier 只读取节点原名，source 是订阅简称。自建和落地订阅可先用正则改名标注身份。",
    "// 可编辑下方字段、分隔符与来源别名。保留角色、地区、倍率和手选标记以供两端分组。",
    "var OPTIONS = " + json({ rename: nodes.rename, sources: nodes.sources }) + ";",
  ].join("\n"),
  [
    "function operator(proxies) {",
    "  return ProxyConfig.rename(proxies, OPTIONS, " + args + ");",
    "}",
  ].join("\n"),
);
const mihomo = await script(
  "src/mihomo/main.ts",
  [
    "// Mihomo · Sub-Store 完整配置或本地复写任选其一。输入需含已展开的 proxies。",
    "// 达到以下倍率只供手选。支持脚本链接参数 #manualFrom=4。",
    "var OPTIONS = { manualFrom: " + String(nodes.manualFrom) + " };",
  ].join("\n"),
  [
    "var PLAN = " + json(plan) + ";",
    "",
    "function main(config) {",
    "  return ProxyConfig.compose(config, PLAN, OPTIONS.manualFrom, " + args + ");",
    "}",
  ].join("\n"),
);

const sample = preview(rename, mihomo, text("tests/fixtures/nodes.yaml"));
function output(dir: string, files: Record<string, string>) {
  mkdirSync(dir, { recursive: true });
  for (const [file, data] of Object.entries(files)) writeFileSync(dir + "/" + file, data);
  console.log(dir + "/  " + Object.keys(files).join("  "));
}
output("dist", { "rename.js": rename, "mihomo.js": mihomo, "loon.lcf": profile });
output("preview", sample);
