import { expandMenus, groupIcons, menuPlan } from "../menus.ts";
import type { Policy } from "../policy.ts";
import type { NodeConfig } from "../settings.ts";
import { loonFilters } from "./filters.ts";
import { loonRules, type LoonSources } from "./rules.ts";

// 只替换原生底稿中单独使用时的拒绝兜底，其他段按原样保留。
function splitBase(base: string) {
  const lines = base.split(/\r?\n/);
  const generated = new Set(["proxy group", "proxy chain", "remote filter", "remote rule"]);
  let start = -1;
  let end = lines.length;
  for (const [i, line] of lines.entries()) {
    const header = /^\[([^\]]+)\](?:\s*#.*)?$/.exec(line.trim())?.[1];
    if (!header) continue;
    const section = header.trim().replace(/\s+/g, " ").toLowerCase();
    if (generated.has(section))
      throw new Error(`loon.lcf 的 [${header}] 由构建生成，请从底稿中移除该段`);
    if (section === "rule") {
      if (start !== -1) throw new Error("loon.lcf 中的 [Rule] 段重复");
      start = i;
    } else if (start !== -1 && end === lines.length) end = i;
  }
  if (start === -1) throw new Error("loon.lcf 缺少 [Rule] 段");
  const rules = lines
    .slice(start + 1, end)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("#"));
  if (rules.length !== 1 || !/^FINAL\s*,\s*REJECT$/i.test(rules[0] ?? ""))
    throw new Error("loon.lcf 的 [Rule] 仅保留 FINAL,REJECT，请在 policy.yaml 中配置分流");
  return { before: lines.slice(0, start), after: lines.slice(end) };
}

function proxySections(nodes: NodeConfig, policy: Policy) {
  const { regions, lines } = loonFilters(nodes);
  const menus = expandMenus(
    menuPlan(policy),
    [...nodes.regions, "其他"],
    ["自动选择", "自建", "落地"],
  );
  const icons = groupIcons(policy, nodes.regions);
  const { auto, relay, loon } = policy.probes;
  const relayOptions =
    "interval = " + String(relay.interval) + ",max-timeout = " + String(loon["relay-timeout-ms"]);
  const autoOptions =
    "interval = " + String(auto.interval) + ",tolerance = " + String(auto.tolerance);

  function group(name: string, definition: string) {
    const icon = icons[name === "落地节点" ? "落地" : name];
    return name + " = " + definition + (typeof icon === "string" ? ",img-url=" + icon : "");
  }

  return [
    "[Proxy Group]",
    "# 没有自建时，给「默认代理」选「自动选择」或可用地区。没有两跳时，把选了「落地」的业务切到「默认代理」。",
    ...menus.map(({ name, proxies }) => group(name, "select," + proxies.join(","))),
    "",
    "# 业务选「落地」才走两跳。「落地节点」只选末端，不按地区再分组。",
    group("落地节点", "select,exits"),
    group("中转", "select,自动中转,relays"),
    group("自建", "select,relays"),
    "",
    "# 地区首项自动，其后可逐个手选。其他地区只供手选。",
    ...regions.map(({ name, key }) => group(name, "select," + name + "自动," + key)),
    group("其他", "select,other"),
    "",
    "# 自动中转按候选顺序选择首个可用节点。手动指定中转时不回退。",
    group("自动中转", "fallback,relays," + relayOptions),
    group("自动选择", "url-test," + regions.map((r) => r.auto).join(",") + "," + autoOptions),
    ...regions.map((r) => group(r.name + "自动", "url-test," + r.auto + "," + autoOptions)),
    "",
    "[Proxy Chain]",
    "# 第一跳由「中转」选择，第二跳由「落地节点」选择。",
    "落地 = 中转,落地节点, udp=true",
    "",
    "[Remote Filter]",
    ...lines,
  ];
}

export function loonProfile(
  base: string,
  nodes: NodeConfig,
  policy: Policy,
  sources: LoonSources,
): string {
  const { before, after } = splitBase(base);
  const { local, remote } = loonRules(policy, sources);
  if (!local.at(-1)?.startsWith("FINAL,")) throw new Error("policy.yaml 缺少 Loon 的 FINAL 兜底");
  return [
    ...before,
    ...proxySections(nodes, policy),
    "",
    "[Rule]",
    ...local,
    "",
    "[Remote Rule]",
    ...remote,
    "",
    ...after,
  ].join(base.includes("\r\n") ? "\r\n" : "\n");
}
