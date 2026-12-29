import { isDeepStrictEqual } from "node:util";
import { z } from "zod";
import { groupIcons, menuPlan } from "../menus.ts";
import { regionCode } from "../regions.ts";
import type { Policy } from "../policy.ts";
import type { MihomoPlan } from "./main.ts";
import { mihomoRules } from "./rules.ts";

const fields = z.record(z.string(), z.unknown());
const baseConfig = z.looseObject({
  "proxy-groups": z.unknown(),
  rules: z.unknown(),
  "rule-providers": z.record(z.string(), fields).default({}),
  tun: fields.optional(),
  dns: fields.optional(),
  sniffer: fields.optional(),
});

function probeSettings({ auto, relay, mihomo }: Policy["probes"]) {
  const test = { url: mihomo.url, "expected-status": mihomo["expected-status"] };
  return {
    health: { enable: true, ...test, interval: auto.interval },
    auto: { tolerance: auto.tolerance, "expected-status": test["expected-status"] },
    relay: { ...test, interval: relay.interval, lazy: mihomo["relay-lazy"] },
  };
}

export function mihomoPlan(input: unknown, policy: Policy, regions: string[]): MihomoPlan {
  const {
    "proxy-groups": fallback,
    rules: fallbackRules,
    "rule-providers": http,
    tun,
    dns,
    sniffer,
    ...fixed
  } = baseConfig.parse(input);
  // 生成时只替换无节点底稿的拒绝兜底，避免覆盖额外手写的分组或规则。
  const group = { name: "默认代理", type: "select", proxies: ["REJECT"] };
  if (!isDeepStrictEqual(fallback, [group]))
    throw new Error(
      "proxy-groups 只保留默认代理和它的 REJECT 候选，请在 policy.yaml 的 groups 中增减业务组",
    );
  if (!isDeepStrictEqual(fallbackRules, ["MATCH,默认代理"]))
    throw new Error("rules 只保留 MATCH,默认代理，请在 policy.yaml 的 routes 中添加分流");

  const { rules, providers } = mihomoRules(policy, http);
  const targets = new Set(["DIRECT", ...policy.groups.map((g) => g.name)]);
  if (!targets.has(group.name)) throw new Error("policy.yaml 缺少底稿引用的默认代理组");
  if (!rules.some((rule) => rule.startsWith("MATCH,")))
    throw new Error("policy.yaml 缺少 Mihomo 的 MATCH 兜底");
  for (const [id, provider] of Object.entries(http)) {
    const proxy = provider["proxy"];
    if (typeof proxy === "string" && !targets.has(proxy))
      throw new Error("rule-providers." + id + ".proxy 引用了未知策略组 " + proxy);
  }

  const base: Record<string, unknown> = {},
    geo: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(fixed)) {
    if (key === "proxies" || key === "proxy-providers" || key.startsWith("x-"))
      throw new Error("请从 Mihomo 原生底稿移除 " + key);
    (key.startsWith("geo") ? geo : base)[key] = value;
  }
  return {
    base,
    geo,
    providers,
    rules,
    network: { tun, dns, sniffer },
    probes: probeSettings(policy.probes),
    menus: menuPlan(policy),
    icons: groupIcons(policy, regions),
    regions: regions.map((name) => ({ name, code: regionCode(name).toLowerCase() })),
    ads: policy.routes.mihomo.some((rule) => rule.to === "广告拦截"),
  };
}
