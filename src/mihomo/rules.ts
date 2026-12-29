import { nativeRules, type Policy, withTarget } from "../policy.ts";

export function mihomoRules(policy: Policy, native: Record<string, string[]>) {
  const rules: string[] = [];
  const providers: Record<string, unknown> = {};
  for (const [id, payload] of Object.entries(policy["rule-sets"])) {
    providers[id] = { type: "inline", behavior: "classical", payload };
  }

  for (const route of policy.routes) {
    if ("native" in route) {
      rules.push(
        ...nativeRules(policy, native, route.native, "to" in route ? route.to : undefined),
      );
      continue;
    }
    const { match, to } = route;
    for (const item of match) {
      if (typeof item !== "string") continue;
      if (item.includes(",")) {
        rules.push(withTarget(item, to));
      } else if (Object.hasOwn(providers, item)) {
        const ips = policy["rule-sets"][item]?.filter((rule) => rule.startsWith("IP-CIDR"));
        const skipDNS = ips?.length && ips.every((rule) => rule.endsWith(",no-resolve"));
        rules.push(`RULE-SET,${item},${to}${skipDNS ? ",no-resolve" : ""}`);
      } else if (item === "download") {
        rules.push(`RULE-SET,download,${to}`);
      } else {
        if (item !== "facebook" && item !== "twitter") rules.push(`GEOSITE,${item},${to}`);
        if (["private", "telegram", "facebook", "twitter", "netflix"].includes(item)) {
          rules.push(`GEOIP,${item},${to},no-resolve`);
        }
      }
    }
  }
  return { rules, providers };
}
