import { z } from "zod";
import type { Policy } from "../policy.ts";
import { ruleId, withTarget } from "../rules.ts";

const sources = z.record(
  ruleId,
  z.strictObject({
    tag: z
      .string()
      .trim()
      .regex(/^[^,={}\r\n]+$/),
    url: z.url({ protocol: /^https?$/ }).regex(/^[^,\s{}]+$/, "地址中的逗号和空格请编码"),
  }),
);
export type LoonSources = z.infer<typeof sources>;

export function parseLoonSources(input: unknown) {
  return sources.parse(input);
}

// 两个段独立保留分流顺序，按出口分段便于直接检查成品。
function section() {
  const lines: string[] = [];
  let previous = "";
  return {
    lines,
    add(to: string, line: string) {
      if (previous && previous !== to) lines.push("");
      lines.push(line);
      previous = to;
    },
  };
}

export function loonRules(policy: Policy, sources: LoonSources) {
  for (const key of Object.keys(sources)) {
    if (Object.hasOwn(policy["rule-sets"], key))
      throw new Error(`自定义集合「${key}」与 Loon 上游重名`);
  }
  const local = section();
  const remote = section();
  for (const rule of policy.routes.loon) {
    const { to } = rule;
    if ("source" in rule) {
      const entry = Object.hasOwn(sources, rule.source) ? sources[rule.source] : undefined;
      if (!entry) throw new Error(`loon-sources.yaml 缺少「${rule.source}」的地址与标签`);
      remote.add(to, `${entry.url}, policy=${to}, tag=${entry.tag}, enabled=true`);
    } else {
      const conditions = "set" in rule ? rule.payload : [rule.condition];
      for (const condition of conditions) local.add(to, withTarget(condition, to));
    }
  }
  return { local: local.lines, remote: remote.lines };
}
