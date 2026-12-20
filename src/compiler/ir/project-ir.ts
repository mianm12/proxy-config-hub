import type { RegionDefinition } from "../../domain/node/index.ts";
import type { RenameField, RenameOptions } from "../../domain/rename/options.ts";

interface RuntimeSectionIr {
  readonly target: string;
  readonly apply: "overlay" | "replace" | "if-absent";
  readonly perField?: true;
  readonly value: unknown;
}

type RegionIr = RegionDefinition;

interface RoutingRegionIr {
  readonly id: string;
  readonly groupName: string;
  readonly type: string;
}

type NodeSelectorIr =
  | {
      readonly kind: "keywords";
      readonly anyName: readonly string[];
      readonly allNames: readonly string[];
      readonly excludeNames: readonly string[];
    }
  | { readonly kind: "regex"; readonly pattern: string; readonly flags: string };

interface ChainEndpointIr {
  readonly id: string;
  readonly groupName: string;
  readonly type: string;
  readonly selector: NodeSelectorIr;
}

interface TransitFallbackIr {
  readonly groupName: string;
  readonly priority: readonly string[];
  readonly mihomo: Readonly<Record<string, unknown>>;
}

interface ChainIr {
  readonly id: string;
  readonly transit: ChainEndpointIr & {
    readonly includeDirect: boolean;
    readonly fallback?: TransitFallbackIr;
  };
  readonly landing: ChainEndpointIr;
}

type GroupMemberIr =
  | { readonly kind: "group"; readonly id: string }
  | {
      readonly kind: "pool";
      readonly id: "all_nodes";
      readonly excludeMultiplierAtOrAbove?: number;
    }
  | {
      readonly kind: "generated";
      readonly id: "chain_groups" | "transit_groups" | "region_groups";
    }
  | { readonly kind: "builtin"; readonly id: string }
  | { readonly kind: "node"; readonly name: string };

interface GroupIr {
  readonly id: string;
  readonly name: string;
  readonly type: string;
  readonly members: readonly GroupMemberIr[];
  readonly hidden: boolean;
  readonly mihomo: Readonly<Record<string, unknown>>;
}

type GroupLayoutItemIr =
  | { readonly kind: "group"; readonly id: string }
  | {
      readonly kind: "generated";
      readonly id: "chain_groups" | "transit_groups" | "region_groups";
    };

interface ProviderConfigIr {
  readonly type: "http" | "file" | "inline";
  readonly behavior: "domain" | "ipcidr" | "classical";
  readonly format?: "yaml" | "text" | "mrs";
  readonly url?: string;
  readonly path?: string;
  readonly interval?: number;
  readonly mihomo: Readonly<Record<string, unknown>>;
}

interface ProviderIr {
  readonly id: string;
  readonly target: string;
  readonly noResolve: boolean;
  readonly config: ProviderConfigIr;
}

type RuleIr =
  | {
      readonly kind: "provider";
      readonly provider: string;
      readonly target: string;
      readonly noResolve: boolean;
    }
  | { readonly kind: "raw"; readonly value: string; readonly target?: string };

type RenameFieldIr = RenameField;

interface RenameProfileIr extends RenameOptions {
  readonly id: string;
}

interface ProjectIr {
  readonly schemaVersion: 2;
  readonly runtimePlan: readonly RuntimeSectionIr[];
  readonly nodeCatalog: readonly RegionIr[];
  readonly routingRegions: readonly RoutingRegionIr[];
  readonly chains: readonly ChainIr[];
  readonly groups: readonly GroupIr[];
  readonly groupLayout: readonly GroupLayoutItemIr[];
  readonly providers: readonly ProviderIr[];
  readonly rules: readonly RuleIr[];
  readonly fallbackGroup: string;
  readonly rejectUnsupportedUdp: boolean;
  readonly renameDefaultProfile: string;
  readonly renameProfiles: readonly RenameProfileIr[];
  readonly deployment: {
    readonly channel: string;
    readonly publicBaseUrl: string | null;
  };
}

export type {
  ChainEndpointIr,
  ChainIr,
  GroupIr,
  GroupLayoutItemIr,
  GroupMemberIr,
  NodeSelectorIr,
  ProjectIr,
  ProviderConfigIr,
  ProviderIr,
  RegionIr,
  RenameFieldIr,
  RenameProfileIr,
  RoutingRegionIr,
  RuleIr,
  RuntimeSectionIr,
};
