import type { RoutingRegionIr } from "../../compiler/ir/project-ir.ts";
import type { NodeMetadata } from "../../domain/node/index.ts";
import type { MihomoProxyGroup } from "./types.ts";

function buildRegionGroups(
  nodes: readonly NodeMetadata[],
  routingRegions: readonly RoutingRegionIr[],
): readonly MihomoProxyGroup[] {
  const routingIds = new Set(routingRegions.map(({ id }) => id));
  const buckets = new Map<string, string[]>();

  for (const metadata of nodes) {
    const region = routingIds.has(metadata.region) ? metadata.region : "OTHER";
    const bucket = buckets.get(region) ?? [];
    bucket.push(metadata.originalName);
    buckets.set(region, bucket);
  }

  return routingRegions.flatMap((region): readonly MihomoProxyGroup[] => {
    const members = buckets.get(region.id);
    return members === undefined || members.length === 0
      ? []
      : [{ name: region.groupName, type: region.type, proxies: members }];
  });
}

export { buildRegionGroups };
