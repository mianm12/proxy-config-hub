import { multiplierPattern, specialPatterns, type NodeConfig } from "../nodes.ts";
import { regionCode, regionPattern } from "../regions.ts";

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

// 地区组直接引用这里生成的筛选名，保证手选与自动使用同一套地区代码。
export function loonFilters(nodes: NodeConfig) {
  const { self, exit, notice, manual } = specialPatterns;
  const ordinary = [self, exit, notice].join("|");
  const autoExclude = [ordinary, manual, multiplierPattern(atLeast(nodes.manualFrom))].join("|");
  const regions = nodes.regions.map((name) => {
    const key = regionCode(name).toLowerCase();
    return { name, key, auto: key + "_auto", pattern: regionPattern(name) };
  });

  function filter(key: string, exclude: string, include = "") {
    const pattern = "(?i)^(?!.*(?:" + exclude + ")).*" + (include ? include + ".*" : "");
    return key + ' = NameRegex, FilterKey = "' + pattern + '"';
  }

  const lines = [
    "# 从当前配置的本地节点和所有订阅中按名称筛选。",
    "# 自建和中转共用候选，选择互相独立。落地只在代理链中使用。",
    filter("relays", notice + "|" + exit, self),
    filter("exits", notice, exit),
    "",
    "# 常用地区的全部普通节点。其他地区和无法识别的节点归到 other。",
    ...regions.map(({ key, pattern }) => filter(key, ordinary, pattern)),
    filter("other", [ordinary, ...regions.map((r) => r.pattern)].join("|")),
    "",
    "# 自动选择排除手选标记和 " + String(nodes.manualFrom) + " 倍及以上的普通节点。",
    ...regions.map(({ auto, pattern }) => filter(auto, autoExclude, pattern)),
  ];
  return { regions, lines };
}
