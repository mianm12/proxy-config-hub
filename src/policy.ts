import { z } from "zod";

const name = z
  .string()
  .trim()
  .regex(/^[^,={}\r\n]+$/);
const source = z
  .string()
  .regex(/^[\p{L}\p{N}][\p{L}\p{N}_.!@-]*$/u, "请填写来源标识或不含出口的域名、IP 条件")
  .refine(
    (id) => id !== "game_download" && id !== "chatgpt_voice",
    "语音和 Steam 下载请使用 native",
  );
const ipv4 = z.cidrv4();
const ipv6 = z.cidrv6();
const condition = z.string().refine((value) => {
  if (/^DOMAIN(?:-SUFFIX|-KEYWORD)?,[^,\s{}]+$/.test(value)) return true;
  const cidr = /^IP-CIDR(6)?,([^,]+)(?:,no-resolve)?$/.exec(value);
  return cidr !== null && (cidr[1] ? ipv6 : ipv4).safeParse(cidr[2]).success;
}, "请填写不含出口的域名或 IP 条件");
const loonOnly = z.strictObject({
  loon: z.union([condition, z.string().regex(/^DOMAIN-WILDCARD,[^,\s{}]+$/)]),
});

const schema = z.strictObject({
  menus: z.record(name, z.array(name).min(1)),
  groups: z.array(z.strictObject({ name, menu: name })).min(1),
  "rule-sets": z.record(source, z.array(condition).min(1)).default({}),
  routes: z
    .array(
      z.union([
        z.strictObject({ to: name, match: z.array(z.union([source, condition, loonOnly])).min(1) }),
        z.strictObject({ native: z.enum(["ads", "final"]) }),
        z.strictObject({ native: z.enum(["chatgpt_voice", "steam"]), to: name }),
      ]),
    )
    .min(1),
});

export type Policy = z.infer<typeof schema>;

function checkTarget(policy: Policy, to: string) {
  if (to !== "DIRECT" && to !== "REJECT" && !policy.groups.some((group) => group.name === to)) {
    throw new Error(`未知分流目标「${to}」`);
  }
}

export function parsePolicy(value: unknown, regions: readonly string[] = []): Policy {
  const policy = schema.parse(value);
  const { menus, groups, routes } = policy;
  const candidates = new Set([
    "DIRECT",
    "REJECT",
    "自动选择",
    "自建",
    "落地",
    "地区",
    "其他",
    ...regions,
  ]);
  const reserved = new Set([
    "PASS",
    "GLOBAL",
    "广告拦截",
    "中转",
    "自动中转",
    "落地节点",
    ...regions.map((region) => region + "自动"),
  ]);
  const graph = new Map<string, string[]>();
  for (const group of groups) {
    if (candidates.has(group.name) || reserved.has(group.name)) {
      throw new Error(`策略组重名或占用保留名称「${group.name}」`);
    }
    const menu = menus[group.menu];
    if (!Object.hasOwn(menus, group.menu) || !menu) {
      throw new Error(`策略组「${group.name}」引用了未知菜单「${group.menu}」`);
    }
    candidates.add(group.name);
    graph.set(group.name, menu);
  }
  for (const [label, menu] of Object.entries(menus)) {
    if (new Set(menu).size !== menu.length) throw new Error(`菜单「${label}」有重复候选`);
    for (const item of menu) {
      if (!candidates.has(item)) throw new Error(`菜单「${label}」引用了未知候选「${item}」`);
    }
  }

  // 检查所有候选，包括当前没有被选中的路径。
  const path = new Set<string>();
  function visit(group: string) {
    const edges = graph.get(group);
    if (!edges) return;
    if (path.has(group)) throw new Error(`策略组循环引用：${[...path, group].join(" → ")}`);
    path.add(group);
    for (const item of edges) visit(item);
    path.delete(group);
    graph.delete(group);
  }
  for (const group of groups) visit(group.name);

  const seen = new Set<string>();
  for (const route of routes) {
    if ("to" in route) checkTarget(policy, route.to);
    if ("native" in route) {
      if (seen.has(route.native)) throw new Error(`重复的原生规则「${route.native}」`);
      seen.add(route.native);
      if (route.native === "final" && route !== routes.at(-1)) {
        throw new Error("final 必须位于 routes 末尾");
      }
    }
  }
  return policy;
}

// 两端的 IP 条件均把出口放在 no-resolve 前面。
export function withTarget(condition: string, to: string): string {
  const option = ",no-resolve";
  return condition.startsWith("IP-CIDR") && condition.endsWith(option)
    ? condition.slice(0, -option.length) + "," + to + option
    : condition + "," + to;
}

export function nativeRules(
  policy: Policy,
  native: Record<string, string[]>,
  id: string,
  to?: string,
): string[] {
  const lines = native[id];
  if (!lines?.length) throw new Error(`缺少原生规则「${id}」`);
  const token = id === "private" ? "{{private}}" : "{{to}}";
  if (to && !lines.some((line) => line.includes(token))) {
    throw new Error(`原生规则「${id}」缺少 ${token}`);
  }
  return lines.map((line) => {
    const rule = to ? line.replaceAll(token, () => to) : line;
    if (/\{\{|\}\}/.test(rule)) throw new Error(`原生规则「${id}」有未解析占位符`);
    // 即使是 AND 等嵌套条件，目标仍在最末一列或 no-resolve 前一列。
    const fields = rule.split(",");
    const target = fields.at(fields.at(-1) === "no-resolve" ? -2 : -1) ?? "";
    if (id !== "ads" || target !== "广告拦截") checkTarget(policy, target);
    return rule;
  });
}
