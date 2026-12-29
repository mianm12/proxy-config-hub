import { z } from "zod";

type Client = "mihomo" | "loon";
type Rule = { to: string } & (
  { condition: string } | { source: string } | { set: string; payload: string[] }
);

const identifier = /^[\p{L}\p{N}][\p{L}\p{N}_.!@-]*$/u;
const keyword =
  /^(?:DOMAIN(?:-SUFFIX|-KEYWORD|-WILDCARD)?|IP-CIDR6?|GEOIP|GEOSITE|RULE-SET|NETWORK|AND|OR|NOT|MATCH|FINAL|no-resolve)$/;
export const ruleId = z
  .string()
  .regex(identifier)
  .refine((s) => !keyword.test(s), "规则关键字不能用作来源名");

const text = z
  .string()
  .trim()
  .min(1)
  .regex(/^[^\r\n{}]+$/);
const list = z.union([text.transform((v) => [v]), z.array(text).min(1)]).default([]);
// 单条、列表和共用条件只在这里归一化，输出端看到的始终是有序列表。
const match = z.union([
  text.transform((v) => ({ mihomo: [v], loon: [v] })),
  z
    .strictObject({ mihomo: list, loon: list })
    .refine((v) => v.mihomo.length + v.loon.length > 0, "至少指定一个客户端"),
]);
export const matches = z.array(match).min(1);

const ipv4 = z.cidrv4();
const ipv6 = z.cidrv6();

function validCondition(value: string, client: Client) {
  if (/^DOMAIN(?:-SUFFIX|-KEYWORD)?,[^,\s]+$/.test(value)) return true;
  const cidr = /^IP-CIDR(6)?,([^,]+)(?:,no-resolve)?$/.exec(value);
  if (cidr) return (cidr[1] ? ipv6 : ipv4).safeParse(cidr[2]).success;

  // 保留客户端的逻辑表达式，只拦截明显混用的原生条件。
  if (/^(?:AND|OR|NOT),\(\(.+\)\)$/.test(value)) {
    return client === "mihomo"
      ? !/\((?:DEST-PORT|DOMAIN-WILDCARD),/.test(value)
      : !/\((?:DST-PORT|GEOSITE|RULE-SET),/.test(value);
  }
  if (client === "loon") {
    return (
      /^DOMAIN-WILDCARD,[^,\s]+$/.test(value) || /^GEOIP,[A-Za-z]{2}(?:,no-resolve)?$/.test(value)
    );
  }
  return /^(?:GEOSITE,[^,\s]+|(?:GEOIP|RULE-SET),[^,\s]+(?:,no-resolve)?|NETWORK,(?:TCP|UDP))$/.test(
    value,
  );
}

const local = text.refine(
  (s) => !/(?:^|\()RULE-SET,/.test(s) && (validCondition(s, "mihomo") || validCondition(s, "loon")),
  "集合只接受不带出口的本地条件",
);
export const ruleSets = z.record(ruleId, z.array(local).min(1)).default({});

function resolveRule(
  client: Client,
  to: string,
  value: string,
  sets: Record<string, string[]>,
): Rule {
  const label = client + " → " + to;
  if (keyword.test(value))
    throw new Error(`${label} 的条件「${value}」不完整，行内数组里含逗号的条件请加引号`);
  if (!identifier.test(value)) {
    if (!validCondition(value, client))
      throw new Error(`${label} 无效条件「${value}」，请检查客户端和出口`);
    return { to, condition: value };
  }
  const payload = localConditions(client, sets, value);
  return payload ? { to, set: value, payload } : { to, source: value };
}

export function localConditions(client: Client, sets: Record<string, string[]>, name: string) {
  const payload = Object.hasOwn(sets, name) ? sets[name] : undefined;
  const invalid = payload?.find((item) => !validCondition(item, client));
  if (invalid) throw new Error(`${client} 不支持集合「${name}」中的 ${invalid}`);
  return payload;
}

// 保留原顺序及重复项。Mihomo 的 UDP 拒绝回退可以紧跟在 MATCH 后。
export function rulesFor(
  client: Client,
  routes: { to: string; match: z.infer<typeof matches> }[],
  sets: Record<string, string[]>,
) {
  const result: Rule[] = [];
  const terminal = client === "mihomo" ? "MATCH" : "FINAL";
  let ended = false;
  for (const { to, match } of routes) {
    for (const value of match.flatMap((entry) => entry[client])) {
      if (ended && !(client === "mihomo" && value === "NETWORK,UDP" && to === "REJECT"))
        throw new Error(`${client} 的 ${value} 排在兜底 ${terminal} 之后`);
      if (value === terminal) {
        ended = true;
        result.push({ to, condition: value });
      } else {
        result.push(resolveRule(client, to, value, sets));
      }
    }
  }
  return result;
}

// 仅移动独立的选项，保留同名域名和嵌套逻辑条件中的 no-resolve。
export function withTarget(condition: string, to: string) {
  const option = ",no-resolve";
  return /^(?:IP-CIDR6?|GEOIP|RULE-SET),[^,]+,no-resolve$/.test(condition)
    ? condition.slice(0, -option.length) + "," + to + option
    : condition + "," + to;
}
