import { groupNodes, type GroupPlan } from "./groups.ts";
import type { ProxyNode } from "../nodes.ts";

type Fields = Record<string, unknown>;

export interface MihomoPlan extends GroupPlan {
  base: Fields;
  geo: Fields;
  providers: Fields;
  rules: string[];
  network: Fields;
}

function object(v: unknown): v is Fields {
  return !!v && typeof v === "object" && !Array.isArray(v);
}

function isProxy(v: unknown): v is ProxyNode {
  return (
    object(v) &&
    typeof v["name"] === "string" &&
    v["name"].trim() !== "" &&
    !v["dialer-proxy"] &&
    !v["underlying-proxy"]
  );
}

// 两种宿主都传入已展开的节点，已有链路或远程节点池不能只截取其中一部分。
export function compose(input: unknown, plan: MihomoPlan, manualFrom: number, args?: unknown) {
  const original = (why: string) => {
    if (typeof console !== "undefined" && typeof console.warn === "function")
      console.warn("[Mihomo] " + why + "，保留原配置。");
    return input;
  };
  if (!object(input)) return original("缺少配置对象");
  const providers = input["proxy-providers"];
  if (providers != null && (!object(providers) || Object.keys(providers).length))
    return original("需要已展开的节点订阅，发现已有代理集合");
  const nodes: unknown = input["proxies"];
  if (!Array.isArray(nodes) || !nodes.length || !nodes.every(isProxy))
    return original("缺少独立节点，或存在需要保留的代理链");
  if (new Set(nodes.map((n) => n.name)).size !== nodes.length)
    return original("存在重复节点名，请先在组合订阅上重命名");

  const threshold = Number(object(args) ? (args["manualFrom"] ?? manualFrom) : manualFrom);
  if (!Number.isSafeInteger(threshold) || threshold < 1) return original("manualFrom 应为正整数");
  const selected = groupNodes(nodes, plan, threshold);
  if (!selected) return original("找不到可用的一跳或普通节点");
  const groupNames = new Set(selected.groups.map((group) => group.name));
  if (selected.top.some((node) => groupNames.has(node.name)))
    return original("节点与策略组重名，请先重命名");

  return {
    ...plan.base,
    "proxy-groups": selected.groups,
    ...plan.geo,
    "rule-providers": plan.providers,
    rules: plan.rules,
    ...plan.network,
    ...(Object.keys(selected.providers).length ? { "proxy-providers": selected.providers } : {}),
    ...(selected.top.length ? { proxies: selected.top } : {}),
  };
}
