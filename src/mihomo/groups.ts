import { identify, type ProxyNode } from "../nodes.ts";
import { expandMenus, type Menu } from "../menus.ts";

type Fields = Record<string, unknown>;
type Group = {
  name: string;
  type: string;
  proxies?: string[];
  use?: string[];
  hidden?: boolean;
  icon?: string;
} & Fields;
interface Provider {
  type: "inline";
  payload: ProxyNode[];
  "health-check"?: Fields;
}

export interface GroupPlan {
  menus: Menu[];
  icons: Record<string, string>;
  regions: { name: string; code: string }[];
  probes: { health: Fields; auto: Fields; relay: Fields };
  ads: boolean;
}

export function groupNodes(nodes: ProxyNode[], plan: GroupPlan, manualFrom: number) {
  const self: ProxyNode[] = [],
    exits: ProxyNode[] = [];
  const pools = new Map(
    plan.regions.map(({ name }) => [name, { auto: [] as ProxyNode[], manual: [] as ProxyNode[] }]),
  );
  const others: ProxyNode[] = [];

  for (const node of nodes) {
    const id = identify(node);
    if (id.notice) continue;
    if (id.role === "self") self.push(node);
    else if (id.role === "exit") exits.push(node);
    else {
      const pool = pools.get(id.region);
      if (!pool) others.push(node);
      else if (id.manual || (id.multiplier !== undefined && id.multiplier >= manualFrom))
        pool.manual.push(node);
      else pool.auto.push(node);
    }
  }

  const providers: Record<string, Provider> = {};
  const areas: Group[] = [],
    automatic: Group[] = [],
    via: Group[] = [];
  const testPools: string[] = [];
  const { probes } = plan;
  for (const { name, code } of plan.regions) {
    const pool = pools.get(name);
    if (!pool) continue;
    const { auto, manual } = pool;
    const group: Group = { name, type: "select" };
    const use: string[] = [];
    if (auto.length) {
      providers[code] = { type: "inline", "health-check": probes.health, payload: auto };
      use.push(code);
      testPools.push(code);
      group.proxies = [name + "自动"];
      automatic.push({
        name: name + "自动",
        type: "url-test",
        use: [code],
        ...probes.auto,
        hidden: true,
      });
    }
    if (manual.length) {
      const key = code + "_manual";
      providers[key] = { type: "inline", payload: manual };
      use.push(key);
    }
    if (use.length) areas.push({ ...group, use });
  }
  if (others.length) {
    providers["other"] = { type: "inline", payload: others };
    areas.push({ name: "其他", type: "select", use: ["other"] });
  }
  if (testPools.length)
    automatic.unshift({
      name: "自动选择",
      type: "url-test",
      use: testPools,
      ...probes.auto,
      hidden: true,
    });

  // 同一批节点可供自建一跳和中转。不要排序，fallback 的优先级来自订阅。
  const top = [...self];
  const relays = self.map((n) => n.name);
  if (relays.length && exits.length) {
    top.push(...exits.map((node) => ({ ...node, "dialer-proxy": "中转" })));
    via.push({ name: "落地", type: "select", proxies: exits.map((n) => n.name) });
    via.push({ name: "中转", type: "select", proxies: ["自动中转", ...relays] });
    via.push({
      name: "自动中转",
      type: "fallback",
      hidden: true,
      proxies: relays,
      ...probes.relay,
    });
  }
  if (relays.length) via.push({ name: "自建", type: "select", proxies: relays });
  if (!areas.length && !self.length) return undefined;

  const menus: Group[] = expandMenus(
    plan.menus,
    areas.map((g) => g.name),
    [...via, ...automatic].map((g) => g.name),
  ).map(({ name, proxies }) => {
    // 整份订阅只有手选线路时，默认等待用户选线，避免自动使用昂贵线路。
    if (name === "默认代理" && !testPools.length && !self.length)
      proxies = ["REJECT", ...proxies.filter((p) => p !== "REJECT")];
    return { name, type: "select", proxies: proxies.length ? proxies : ["REJECT"] };
  });
  if (plan.ads) {
    const before = menus.findIndex((m) => m.name === "漏网之鱼");
    menus.splice(before < 0 ? menus.length : before, 0, {
      name: "广告拦截",
      type: "select",
      proxies: ["REJECT", "PASS"],
    });
  }
  const groups = [...menus, ...via, ...areas, ...automatic];
  groups.push({
    name: "GLOBAL",
    type: "select",
    hidden: true,
    proxies: groups.filter((g) => !g.hidden).map((g) => g.name),
  });
  for (const group of groups) {
    const icon = plan.icons[group.name];
    if (typeof icon === "string") group.icon = icon;
  }
  return { groups, providers, top };
}
