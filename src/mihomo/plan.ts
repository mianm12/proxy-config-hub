import { z } from "zod";
import { menuPlan } from "../menus.ts";
import { regionCode } from "../regions.ts";
import type { Policy } from "../policy.ts";
import type { MihomoPlan } from "./main.ts";
import { mihomoRules } from "./rules.ts";

const fields = z.record(z.string(), z.unknown());
const template = z.looseObject({
  "x-probes": z.strictObject({ health: fields, auto: fields, relay: fields }),
  "x-native": z.record(z.string(), z.array(z.string())),
  "rule-providers": z.record(z.string(), fields),
  dns: fields,
  tun: fields,
  sniffer: fields,
});

export function mihomoPlan(input: unknown, policy: Policy, regions: string[]): MihomoPlan {
  const {
    "x-probes": probes,
    "x-native": native,
    "rule-providers": http,
    tun,
    dns,
    sniffer,
    ...fixed
  } = template.parse(input);
  const { rules, providers: local } = mihomoRules(policy, native);
  const providers = { ...http, ...local };
  const targets = new Set(["DIRECT", ...policy.groups.map((g) => g.name)]);
  for (const [id, provider] of Object.entries(http)) {
    const proxy = provider["proxy"];
    if (typeof proxy === "string" && !targets.has(proxy))
      throw new Error("rule-providers." + id + ".proxy 引用了未知策略组 " + proxy);
  }
  for (const line of rules) {
    for (const match of line.matchAll(/(?:^|\()RULE-SET,([^,)]+)/g)) {
      const key = match[1] ?? "";
      if (!Object.hasOwn(providers, key)) throw new Error("缺少规则提供者 " + key);
    }
  }
  for (const name of Object.keys(local))
    if (Object.hasOwn(http, name)) throw new Error("自定义和远程规则集重名 " + name);
  for (const key of ["proxies", "proxy-groups", "proxy-providers", "rules"])
    if (Object.hasOwn(fixed, key)) throw new Error("请从原生模板移除动态生成的字段 " + key);
  const base: Record<string, unknown> = {},
    geo: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(fixed))
    (key.startsWith("geo") ? geo : base)[key] = value;
  return {
    base,
    geo,
    providers,
    rules,
    network: { tun, dns, sniffer },
    probes,
    menus: menuPlan(policy),
    regions: regions.map((name) => ({ name, code: regionCode(name).toLowerCase() })),
    ads: policy.routes.some((r) => "native" in r && r.native === "ads"),
  };
}
