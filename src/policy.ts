import { z } from "zod";
import { matches, ruleSets, rulesFor } from "./rules.ts";

const name = z
  .string()
  .trim()
  .regex(/^[^,={}\r\n]+$/);
// Loon 用逗号分隔策略组选项，链接中的逗号需编码为 %2C。
const icon = z
  .url({ protocol: /^https$/ })
  .refine(
    (url) => /^https:\/\/[^\s,]+$/i.test(url),
    "图标请填写完整的 HTTPS 链接，空格和逗号需编码",
  );

const probes = z.strictObject({
  auto: z.strictObject({ interval: z.int().positive(), tolerance: z.int().nonnegative() }),
  relay: z.strictObject({ interval: z.int().positive() }),
  mihomo: z.strictObject({
    url: z.url({ protocol: /^https?$/ }),
    "expected-status": z.int().min(100).max(599),
    "relay-lazy": z.boolean(),
  }),
  loon: z.strictObject({ "relay-timeout-ms": z.int().positive() }),
});

const schema = z.strictObject({
  menus: z.record(name, z.array(name).min(1)),
  groups: z.array(z.strictObject({ name, menu: name, icon: icon.optional() })).min(1),
  "generated-icons": z.record(name, icon).default({}),
  probes,
  routes: z.array(z.strictObject({ to: name, match: matches })).min(1),
  "rule-sets": ruleSets,
});

export type Policy = ReturnType<typeof parsePolicy>;

export function parsePolicy(value: unknown, regions: readonly string[] = []) {
  const { routes, ...policy } = schema.parse(value);
  const { menus, groups } = policy;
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

  const targets = new Set(["DIRECT", "REJECT", "广告拦截", ...groups.map((group) => group.name)]);
  for (const { to, match } of routes) {
    if (to === "广告拦截" && match.some((entry) => entry.loon.length))
      throw new Error("广告拦截组仅供 mihomo 使用");
    if (!targets.has(to)) throw new Error(`未知分流目标「${to}」`);
  }
  return {
    ...policy,
    routes: {
      mihomo: rulesFor("mihomo", routes, policy["rule-sets"]),
      loon: rulesFor("loon", routes, policy["rule-sets"]),
    },
  };
}
