import path from "node:path";

import { describe, expect, it } from "vitest";

import { loadRawProject } from "../../../src/compiler/load-raw-project.ts";

describe("v2 config 结构", () => {
  it("只通过 manifest 加载全部声明文件", () => {
    const project = loadRawProject(path.resolve(process.cwd(), "config"));
    const groups = project.modules.flatMap((module) => module.data.groups);
    const providerReferences = project.modules.flatMap((module) =>
      module.data["rule-blocks"].flatMap((block) => block.providers ?? []),
    );

    expect(project.manifest.data["schema-version"]).toBe(2);
    expect(project.runtime).toHaveLength(5);
    expect(project.modules).toHaveLength(10);
    expect(project.routerManagement.file).toBe(
      path.resolve(process.cwd(), "config/routing/router-management.yaml"),
    );
    expect(providerReferences).toContainEqual({ generated: "router_management" });
    expect(groups).toHaveLength(31);
    expect(providerReferences).toHaveLength(109);
    expect(project.routingRegions.data.regions).toHaveLength(28);
    expect(project.nodeCatalog.data.regions).toHaveLength(27);
    expect(project.renameProfiles.data.profiles).toHaveProperty("airport");
    expect(project.renameProfiles.data.profiles).toHaveProperty("self_hosted");
    expect(project.renameProfiles.data.profiles).toHaveProperty("standard");
    expect(project.renameProfiles.data["default-profile"]).toBe("standard");
  });
});
