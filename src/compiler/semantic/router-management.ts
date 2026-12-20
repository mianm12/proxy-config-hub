import type { ProviderConfigIr } from "../ir/project-ir.ts";
import type { LoadedRuntimeYaml, RawProject } from "../load-raw-project.ts";
import { dnsPolicySchema, type RawRuntimeConfig } from "../schema/raw/runtime.ts";
import type { DiagnosticCollector } from "./diagnostic-collector.ts";

const ROUTER_MANAGEMENT_ID = "router-management";

interface RouterManagementCompilationResult {
  readonly domains: ReadonlySet<string>;
  readonly policy: Readonly<Record<string, readonly string[]>>;
  readonly provider: ProviderConfigIr;
}

function compileRouterManagement(
  project: RawProject,
  diagnostics: DiagnosticCollector,
): RouterManagementCompilationResult {
  const loaded = project.routerManagement;
  const brands = new Set<string>();
  const domains = new Set<string>();
  const byServers = new Map<string, { servers: string[]; domains: string[] }>();

  loaded.data.brands.forEach((entry, brandIndex) => {
    if (brands.has(entry.brand)) {
      diagnostics.error(
        "CFG_DUPLICATE_NAME",
        `路由器品牌重复: ${entry.brand}`,
        loaded.source.locate(["brands", brandIndex, "brand"]),
      );
    }
    brands.add(entry.brand);
    // v1.19.35 在 #DIRECT 后需要显式传 true，省略参数值会导致直连解析失败。
    const suffix = entry["disable-ipv6"] ? "#DIRECT&disable-ipv6=true" : "#DIRECT";
    const servers = entry.dns.map((address) => `${address}${suffix}`);
    // 只合并完整上游列表（含顺序和参数）相同的策略，内联规则仍按原始品牌顺序输出。
    const key = JSON.stringify(servers);
    const group = byServers.get(key) ?? { servers, domains: [] };
    byServers.set(key, group);
    entry.domains.forEach((domain, domainIndex) => {
      if (domains.has(domain)) {
        diagnostics.error(
          "CFG_ROUTER_DOMAIN_DUPLICATE",
          `路由器管理域名重复: ${domain}`,
          loaded.source.locate(["brands", brandIndex, "domains", domainIndex]),
        );
        return;
      }
      domains.add(domain);
      group.domains.push(domain);
    });
  });

  const references = project.modules.flatMap((module) =>
    module.data["rule-blocks"].flatMap((block) =>
      (block.providers ?? []).filter((reference) => "generated" in reference),
    ),
  );
  if (references.length !== 1) {
    diagnostics.error(
      "CFG_ROUTER_PROVIDER_REFERENCE",
      "必须在路由模块中精确引用一次 generated: router_management",
      project.manifest.source.locate(["routing", "router-management"]),
    );
  }
  if (
    !project.manifest.data.runtime.some(
      (item) => item.target === "dns" && "source" in item && item.apply === "replace",
    )
  ) {
    diagnostics.error(
      "CFG_ROUTER_DNS_TARGET",
      "路由器管理映射要求声明 apply: replace 的 dns source",
      project.manifest.source.locate(["runtime"]),
    );
  }

  return {
    domains,
    policy: Object.fromEntries(
      Array.from(byServers.values(), (group) => [group.domains.join(","), group.servers]),
    ),
    provider: {
      type: "inline",
      behavior: "domain",
      format: "yaml",
      mihomo: { payload: [...domains] },
    },
  };
}

function mergeRouterDnsPolicy(
  loaded: LoadedRuntimeYaml,
  generated: RouterManagementCompilationResult,
  diagnostics: DiagnosticCollector,
): RawRuntimeConfig {
  const value = loaded.data["nameserver-policy"];
  const result = dnsPolicySchema.safeParse(value === undefined ? {} : value);
  if (!result.success) {
    diagnostics.error(
      "CFG_DNS_INVALID",
      "nameserver-policy 必须是 DNS 上游映射",
      loaded.source.locate(["nameserver-policy"]),
    );
    return loaded.data;
  }

  for (const key of Object.keys(result.data)) {
    const normalized = key.trim().toLowerCase();
    const isRuleSet = normalized.startsWith("rule-set:");
    const conflicts = normalized.split(",").some((part) => {
      const name = part.trim().replace(/\.$/, "");
      return (
        name === `rule-set:${ROUTER_MANAGEMENT_ID}` ||
        (isRuleSet ? name === ROUTER_MANAGEMENT_ID : generated.domains.has(name))
      );
    });
    if (conflicts) {
      diagnostics.error(
        "CFG_ROUTER_DNS_CONFLICT",
        `管理域名 DNS 只能在品牌映射中维护，不能重复声明策略: ${key}`,
        loaded.source.locate(["nameserver-policy", key]),
      );
    }
  }

  // 只装配这个受管字段；普通 DNS 策略及其他原生 DNS 设置原样保留。
  return {
    ...loaded.data,
    "nameserver-policy": { ...generated.policy, ...result.data },
  };
}

export { compileRouterManagement, mergeRouterDnsPolicy, ROUTER_MANAGEMENT_ID };
export type { RouterManagementCompilationResult };
