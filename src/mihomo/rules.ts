import type { Policy } from "../policy.ts";
import { localConditions, withTarget } from "../rules.ts";

export function mihomoRules(policy: Policy, external: Record<string, unknown> = {}) {
  const sets = policy["rule-sets"];
  for (const id of Object.keys(external)) {
    if (Object.hasOwn(sets, id)) throw new Error("自定义和远程规则集重名 " + id);
  }
  const providers = { ...external };
  const rules: string[] = [];

  for (const rule of policy.routes.mihomo) {
    if ("source" in rule) {
      const id = rule.source;
      if (Object.hasOwn(external, id))
        throw new Error(`「${id}」也是规则提供者，请明确写 RULE-SET,${id} 或 GEOSITE,${id}`);
      rules.push(`GEOSITE,${id},${rule.to}`);
    } else if ("set" in rule) {
      // 域名和 IP 混合时由 IP 条件决定是否允许解析。
      const { set, payload, to } = rule;
      providers[set] = { type: "inline", behavior: "classical", payload };
      const ips = payload.filter((value) => /^(?:IP-CIDR6?|GEOIP),/.test(value));
      const noResolve = ips.length > 0 && ips.every((value) => value.endsWith(",no-resolve"));
      rules.push(`RULE-SET,${set},${to}${noResolve ? ",no-resolve" : ""}`);
    } else {
      // 组合条件也可以引用提供者。只生成 Mihomo 实际使用的集合。
      for (const match of rule.condition.matchAll(/(?:^|\()RULE-SET,([^,)]+)/g)) {
        const key = match[1] ?? "";
        if (Object.hasOwn(providers, key)) continue;
        const payload = localConditions("mihomo", sets, key);
        if (!payload) throw new Error("缺少规则提供者 " + key);
        providers[key] = { type: "inline", behavior: "classical", payload };
      }
      rules.push(withTarget(rule.condition, rule.to));
    }
  }
  return { rules, providers };
}
