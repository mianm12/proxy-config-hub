import labels from "../data/labels.json" with { type: "json" };
import { locate } from "./regions.ts";
import type { NodeConfig } from "./settings.ts";

export type { NodeConfig } from "./settings.ts";
export interface ProxyNode {
  name: string;
  [key: string]: unknown;
}

export const renameFields = [
  "flag",
  "region",
  "city",
  "role",
  "number",
  "source",
  "vendor",
  "tier",
  "multiplier",
  "manual",
  "protocol",
  "type",
  "transport",
  "security",
  "flow",
  "line",
  "tags",
] as const;

// 同一组片段供 JS 和 Loon 使用。裸写的「中转」只是线路描述。
export const specialPatterns = labels.patterns;

const self = new RegExp(specialPatterns.self, "i");
const exit = new RegExp(specialPatterns.exit, "i");
const manual = new RegExp(specialPatterns.manual, "i");
const notice = new RegExp(specialPatterns.notice, "i");

// 传入整数部分的正则，允许非数字后的点分隔符，防止把 0.5x 里的 5 当成独立倍率。
export function multiplierPattern(amount: string): string {
  const value = "(?![0０][1-9１-９][.．])[0０]*(?:" + amount + ")(?:[.．][0-9０-９]+)?";
  const start =
    "(?<![0-9０-９])(?:(?<![0-9０-９][.．])|(?<=(?<![0-9])0[1-9][.])|(?=[0-9]+[.][0-9]+ *[倍x×]))";
  return (
    "(?:" +
    start +
    value +
    " *(?:倍(?!率)|×(?![0-9０-９])|[xｘ](?![a-z0-9０-９]))|(?:(?<![a-z])[xｘ×]|倍率 *[:：=]?) *" +
    value +
    "(?![0-9０-９]))"
  );
}

const rates = new RegExp(multiplierPattern("0|[1-9][0-9]*"), "gi");

function sourceInfo(node: ProxyNode, options: NodeConfig) {
  const id = typeof node["_subName"] === "string" ? node["_subName"] : "";
  const display = typeof node["_subDisplayName"] === "string" ? node["_subDisplayName"] : "";
  const source = Object.prototype.hasOwnProperty.call(options.sources, id)
    ? options.sources[id]
    : undefined;
  // 避免把订阅标题里的「落地」「套餐」误传成节点身份或公告。
  const title = display || id;
  const reserved = [self, exit, notice, manual].some((pattern) => pattern.test(title));
  return { alias: source?.alias, subscription: reserved ? "" : title, role: source?.role };
}

export function identify(node: ProxyNode, options?: NodeConfig) {
  const name = node.name.normalize("NFKC");
  const mapped = options && sourceInfo(node, options);
  let role: "ordinary" | "self" | "exit" = "ordinary";
  if (exit.test(name) || mapped?.role === "落地") role = "exit";
  else if (self.test(name) || mapped?.role === "自建") role = "self";

  let multiplier: number | undefined;
  const withoutRate = name.replace(rates, (rate) => {
    const value = Number(/[0-9]+(?:[.][0-9]+)?/.exec(rate)?.[0]);
    multiplier = Math.max(multiplier ?? 0, value);
    return " ";
  });
  const { region, city, flag, rest } = locate(withoutRate);
  const number = /(?<![a-z0-9])([0-9]{1,3})(?![a-z0-9])/i.exec(rest)?.[1] ?? "";
  return {
    region,
    city,
    flag,
    role,
    multiplier,
    number: number ? number.padStart(2, "0") : "",
    // 自建和落地已带身份，默认省去整条订阅的名称。显式简称仍可用。
    source: mapped?.alias ?? (role === "ordinary" ? (mapped?.subscription ?? "") : ""),
    manual: manual.test(name),
    notice: notice.test(name),
  };
}
