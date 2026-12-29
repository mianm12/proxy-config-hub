import { nativeRules, type Policy, withTarget } from "../policy.ts";

export function loonRules(policy: Policy, native: Record<string, string[]>, templates: string[]) {
  const local: string[] = [];
  const remote: string[] = [];
  const sources = new Map<string, string>();
  for (const line of templates) {
    const id = /,\s*policy=\{\{([^,{}]+)\}\}(?:,|$)/.exec(line)?.[1];
    if (!id) throw new Error("Loon 远程规则需要 policy={{标识}}");
    if (sources.has(id)) throw new Error(`重复的 Loon 远程规则「${id}」`);
    if (Object.hasOwn(policy["rule-sets"], id))
      throw new Error(`自定义集合「${id}」与 Loon 上游重名`);
    sources.set(id, line);
  }

  function subscribe(id: string, to: string) {
    const line = sources.get(id);
    if (!line) throw new Error(`缺少 Loon 远程规则「${id}」`);
    const rule = line.replace(`{{${id}}}`, () => to);
    if (/\{\{|\}\}/.test(rule)) throw new Error(`Loon 远程规则「${id}」有未解析占位符`);
    remote.push(rule);
  }

  // 只遍历一次业务顺序，让本地和远程各自保留相对顺序。
  for (const route of policy.routes) {
    if ("native" in route) {
      switch (route.native) {
        case "ads":
          break;
        case "chatgpt_voice":
          subscribe("chatgpt_voice", route.to);
          break;
        case "steam":
          local.push(...nativeRules(policy, native, "steam", route.to));
          subscribe("game_download", route.to);
          break;
        case "final":
          local.push(...nativeRules(policy, native, "final"));
          break;
      }
      continue;
    }

    const { match, to } = route;
    for (const item of match) {
      if (typeof item !== "string") {
        local.push(withTarget(item.loon, to));
      } else if (item.includes(",")) {
        local.push(withTarget(item, to));
      } else if (Object.hasOwn(policy["rule-sets"], item)) {
        for (const rule of policy["rule-sets"][item] ?? []) local.push(withTarget(rule, to));
      } else {
        if (item === "private") local.push(...nativeRules(policy, native, item, to));
        subscribe(item, to);
      }
    }
  }
  return { local, remote };
}
