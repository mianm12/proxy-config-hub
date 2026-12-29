import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { build } from "esbuild";
import { parse } from "yaml";
import { parseNodes } from "./src/settings.ts";
import { parsePolicy } from "./src/policy.ts";
import { mihomoPlan } from "./src/mihomo/plan.ts";
import { loonProfile } from "./src/loon/profile.ts";
import { preview } from "./src/preview.ts";

const text = (file: string) => readFileSync(file, "utf8");
function input<T>(file: string, read: (data: unknown) => T): T {
  try {
    return read(parse(text(file), { merge: true, uniqueKeys: true }) as unknown);
  } catch (error) {
    throw new Error(
      file + " 配置无效\n" + (error instanceof Error ? error.message : String(error)),
      { cause: error },
    );
  }
}
const nodes = input("config/nodes.yaml", parseNodes);
const policy = input("config/policy.yaml", (v) => parsePolicy(v, nodes.regions));
const plan = input("config/mihomo.yaml", (v) => mihomoPlan(v, policy, nodes.regions));
const profile = loonProfile(text("config/loon.lcf"), nodes, policy);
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
