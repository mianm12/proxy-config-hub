import { expandMenus, menuPlan } from "../menus.ts";
import { multiplierPattern, specialPatterns, type NodeConfig } from "../nodes.ts";
import { regionCode, regionPattern } from "../regions.ts";
import type { Policy } from "../policy.ts";
import { loonRules } from "./rules.ts";

// 例：门槛 4 包括 4–9 和所有两位及以上整数。可选小数由共享倍率表达式识别。
function atLeast(value: number) {
  const digits = String(value);
  // 原始订阅未经 JS 归一化，Loon 也要能读全角倍率。
  const wide = (digit: number) => String.fromCharCode(0xff10 + digit);
  const patterns: string[] = [];
  let prefix = "";
  for (const [i, digit] of Array.from(digits).entries()) {
    const next = Number(digit) + 1;
    if (next <= 9)
      patterns.push(
        prefix +
          "[" +
          String(next) +
          "-9" +
          wide(next) +
          "-９]" +
          "[0-9０-９]".repeat(digits.length - i - 1),
      );
    prefix += "[" + digit + wide(Number(digit)) + "]";
  }
  patterns.push(prefix, "[1-9１-９][0-9０-９]{" + String(digits.length) + ",}");
  return patterns.join("|");
}

function filters(nodes: NodeConfig) {
  const { self, exit, notice, manual } = specialPatterns;
  const ordinary = [self, exit, notice].join("|");
  const price = multiplierPattern(atLeast(nodes.manualFrom));
  const filter = (key: string, exclude: string, include = "") =>
    key +
    ' = NameRegex, FilterKey = "(?i)^(?!.*(?:' +
    exclude +
    ")).*" +
    include +
    (include ? ".*" : "") +
    '"';
  const entries = nodes.regions.map((region) => ({
    key: regionCode(region).toLowerCase(),
    pattern: regionPattern(region),
  }));
  return [
    filter("relays", notice + "|" + exit, self),
    filter("exits", notice, exit),
    "",
    "# 常用地区的全部普通节点。其他地区和无法识别的节点归到 other。",
    ...entries.map(({ key, pattern }) => filter(key, ordinary, pattern)),
    filter("other", [ordinary, ...entries.map((x) => x.pattern)].join("|")),
    "",
    "# 自动选择排除手选标记和 " + String(nodes.manualFrom) + " 倍及以上的普通节点。",
    ...entries.map(({ key, pattern }) =>
      filter(key + "_auto", [ordinary, manual, price].join("|"), pattern),
    ),
  ].join("\n");
}

function rulesOf(text: string) {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("#"));
}

function section(text: string, name: string) {
  const part = text.split("[" + name + "]");
  if (part.length !== 2 || !part[1]) throw new Error("loon.lcf 需要唯一的 [" + name + "] 段");
  return part[1].split(/^\[/m)[0] ?? "";
}

export function loonProfile(template: string, nodes: NodeConfig, policy: Policy) {
  const remote = section(template, "Remote Rule");
  const local = section(template, "Rule");
  const native: Record<string, string[]> = {};
  for (const block of local.split(/^# @/m).slice(1)) {
    const [key, ...body] = block.split("\n");
    if (!key || Object.hasOwn(native, key.trim()))
      throw new Error("loon.lcf 的本地规则标记无效或重复");
    native[key.trim()] = rulesOf(body.join("\n"));
  }
  const rules = loonRules(policy, native, rulesOf(remote));
  const regions = [...nodes.regions, "其他"];
  const menus = expandMenus(menuPlan(policy), regions, ["自动选择", "自建", "落地"]);
  const code = (region: string) => regionCode(region).toLowerCase();
  const options: Record<string, string[]> = {
    menus: menus.map((m) => m.name + " = select," + m.proxies.join(",")),
    regions: [
      ...nodes.regions.map((r) => r + " = select," + r + "自动," + code(r)),
      "其他 = select,other",
    ],
    auto: [
      "自动选择 = url-test," + nodes.regions.map((r) => code(r) + "_auto").join(","),
      ...nodes.regions.map((r) => r + "自动 = url-test," + code(r) + "_auto"),
    ],
    filters: [filters(nodes)],
  };

  // 分流顺序不变。相邻出口变化时留一空行，便于直接检查 LCF。
  const expand = (rows: string[]) => {
    let previous = "";
    return (
      "\n" +
      rows
        .map((line) => {
          const policy =
            /,\s*policy=([^,]+)/.exec(line)?.[1] ??
            line
              .replace(/,no-resolve$/, "")
              .split(",")
              .at(-1) ??
            "";
          const gap = previous && previous !== policy ? "\n" : "";
          previous = policy;
          return gap + line;
        })
        .join("\n") +
      "\n\n"
    );
  };
  const text = template
    .replace(local, () => expand(rules.local))
    .replace(remote, () => expand(rules.remote))
    .replace(
      /^\{\{(menus|regions|auto|filters)\}\}(,.*)?$/gm,
      (_, id: string, suffix?: string) =>
        options[id]?.map((line) => line + (suffix ?? "")).join("\n") ?? "",
    );
  if (/\{\{|\}\}/.test(text)) throw new Error("loon.lcf 存在未填入的模板字段");
  return text;
}
