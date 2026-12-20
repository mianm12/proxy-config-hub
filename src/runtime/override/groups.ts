import type { GroupIr, GroupLayoutItemIr } from "../../compiler/ir/project-ir.ts";
import type { Diagnostic } from "../../domain/diagnostics/diagnostic.ts";
import type { NodeMetadata } from "../../domain/node/index.ts";
import type { MihomoProxyGroup } from "./types.ts";

interface GroupRuntimeContext {
  readonly allNodes: readonly NodeMetadata[];
  readonly chainGroups: readonly MihomoProxyGroup[];
  readonly transitGroups: readonly MihomoProxyGroup[];
  readonly regionGroups: readonly MihomoProxyGroup[];
  readonly reportDiagnostic: (diagnostic: Diagnostic) => void;
}

function buildConfiguredGroup(
  group: GroupIr,
  groupNames: ReadonlyMap<string, string>,
  context: GroupRuntimeContext,
): MihomoProxyGroup {
  const proxies = group.members.flatMap((member): readonly string[] => {
    if (member.kind === "group") return [groupNames.get(member.id) ?? member.id];
    if (member.kind === "pool") {
      const threshold = member.excludeMultiplierAtOrAbove;
      return context.allNodes
        .filter(
          ({ multiplier }) =>
            threshold === undefined || multiplier === undefined || multiplier < threshold,
        )
        .map(({ originalName }) => originalName);
    }
    if (member.kind === "builtin") return [member.id];
    if (member.kind === "node") return [member.name];
    if (member.id === "chain_groups") return context.chainGroups.map(({ name }) => name);
    if (member.id === "transit_groups") {
      // 业务组只引用外层选择器，避免绕过用户手动指定的中转。
      return context.transitGroups.filter(({ type }) => type === "select").map(({ name }) => name);
    }
    return context.regionGroups.map(({ name }) => name);
  });

  if (
    proxies.length === 0 &&
    group.members.some(
      (member) => member.kind === "pool" && member.excludeMultiplierAtOrAbove !== undefined,
    )
  ) {
    proxies.push("REJECT");
    context.reportDiagnostic({
      code: "OVERRIDE_FILTERED_POOL_EMPTY",
      severity: "warning",
      message: `策略组 ${group.name} 按倍率过滤后没有候选节点，已设为 REJECT，请手动选择其他组`,
    });
  }
  return { ...group.mihomo, name: group.name, type: group.type, proxies };
}

function buildProxyGroups(
  groups: readonly GroupIr[],
  layout: readonly GroupLayoutItemIr[],
  context: GroupRuntimeContext,
): readonly MihomoProxyGroup[] {
  const groupsById = new Map(groups.map((group) => [group.id, group]));
  const groupNames = new Map(groups.map((group) => [group.id, group.name]));

  return layout.flatMap((item): readonly MihomoProxyGroup[] => {
    if (item.kind === "generated") {
      if (item.id === "chain_groups") return context.chainGroups;
      if (item.id === "transit_groups") return context.transitGroups;
      return context.regionGroups;
    }

    const group = groupsById.get(item.id);
    return group === undefined ? [] : [buildConfiguredGroup(group, groupNames, context)];
  });
}

export { buildProxyGroups };
export type { GroupRuntimeContext };
