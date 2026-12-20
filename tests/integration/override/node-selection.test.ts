import { describe, expect, it } from "vitest";
import { z } from "zod";

import { CONFIG_ROOT } from "../../../src/build/paths.ts";
import { compileProject } from "../../../src/compiler/compile-project.ts";
import { compileOverride } from "../../../src/runtime/override/index.ts";
import { renameProxies } from "../../../src/runtime/rename/index.ts";

const project = compileProject(CONFIG_ROOT);
const groupsSchema = z.array(z.looseObject({ name: z.string(), proxies: z.array(z.string()) }));

function assemble(names: string[], settings = project) {
  const proxies = names.map((name) => ({ name, type: "socks5" }));
  const { config, diagnostics } = compileOverride({ proxies }, settings);
  const groups = groupsSchema.parse(config["proxy-groups"]);
  return {
    config,
    diagnostics,
    groups,
    members: (name: string) => groups.find((group) => group.name === name)?.proxies,
  };
}

describe("节点倍率与中转回退", () => {
  it("机场重命名再覆写时只按倍率过滤，序号达到 04 的低倍率线路仍可自动选择", () => {
    const profile = project.renameProfiles.find(({ id }) => id === "airport");
    if (!profile) throw new Error("缺少机场命名配置");
    const input = ["香港 3倍", "香港 3倍", "香港 3倍", "香港 3倍", "香港 x4", "HK×4.5"].map(
      (name) => ({
        name,
        type: "trojan",
        _subDisplayName: "示例机场",
        "skip-cert-verify": true,
      }),
    );
    const { proxies } = renameProxies(input, profile, project.nodeCatalog);
    const { config } = compileOverride({ proxies }, project);
    const groups = groupsSchema.parse(config["proxy-groups"]);
    expect(groups.find(({ name }) => name === "⚡ 自动选择")?.proxies).toEqual(
      ["01", "02", "03", "04"].map((seq) => `[示例机场] 🇭🇰 HK [trojan] 3× ${seq}`),
    );
    expect(proxies.at(-2)?.name).toBe("[示例机场] 🇭🇰 HK [trojan] 4× 01");
    expect(proxies.at(-1)?.name).toBe("[示例机场] 🇭🇰 HK [trojan] 4.5× 01");
    expect(config["proxies"]).toEqual(proxies);
  });

  it("仅从自动选择排除达到阈值的节点，未标注和小数倍率按原序保留", () => {
    const kept = ["香港 3× 09", "香港 3.99× 04", "香港 1× 07", "香港 10"];
    const names = ["香港 4× 01", ...kept, "香港 10× 02", "香港 x4.5", "香港 6倍"];
    const { members, config } = assemble(names);
    expect(members("⚡ 自动选择")).toEqual(kept);
    expect(members("🔧 手动选择")).toEqual(names);
    expect(members("🇭🇰 香港")).toEqual(names);
    expect(config["proxies"]).toHaveLength(names.length);
  });

  it("过滤后无候选时明确拒绝并告警，手动组仍可用", () => {
    const names = ["香港 4× 01", "美国 8× 03"];
    const { members, diagnostics } = assemble(names);
    expect(members("⚡ 自动选择")).toEqual(["REJECT"]);
    expect(members("🔧 手动选择")).toEqual(names);
    expect(diagnostics).toContainEqual(
      expect.objectContaining({ code: "OVERRIDE_FILTERED_POOL_EMPTY", severity: "warning" }),
    );
  });

  it("只有外层中转组引用隐藏回退，保留手动选择，其他候选稳定排在后面", () => {
    const candidates = [
      "Transit bwh 01",
      "Transit DMIT 01",
      "Transit DMIT 02",
      "Transit Z",
      "Transit A",
    ];
    const { groups, members, config } = assemble([
      "Transit Z",
      "Transit DMIT 02",
      "Transit A",
      "Transit bwh 01",
      "Transit DMIT 01",
      "Transit XHTTP",
      "Relay-01",
    ]);
    expect(members("🔀 中转")).toEqual(["🔄 自动回退", ...candidates]);
    expect(groups.find(({ name }) => name === "🔄 自动回退")).toEqual({
      name: "🔄 自动回退",
      type: "fallback",
      hidden: true,
      proxies: candidates,
      url: "https://www.gstatic.com/generate_204",
      "expected-status": 204,
      interval: 120,
      timeout: 5000,
      lazy: false,
    });
    expect(
      groups.filter(({ proxies }) => proxies.includes("🔄 自动回退")).map(({ name }) => name),
    ).toEqual(["🔀 中转"]);
    expect(members("📥 开发资源")).not.toContain("🔀 中转");
    expect(members("🔧 手动选择")).toEqual(expect.arrayContaining(candidates));
    expect(config["proxies"]).toContainEqual({
      name: "Relay-01",
      type: "socks5",
      "dialer-proxy": "🔀 中转",
    });
  });

  it("自动池倍率限制不影响中转或落地，手动直连选项也不进入回退组", () => {
    const [chain] = project.chains;
    if (!chain) throw new Error("缺少示例链路");
    const transits = ["Transit 4× 01", "Transit 8× 01"];
    const { members } = assemble([...transits, "Relay 6× 01", "普通 01"], {
      ...project,
      chains: [{ ...chain, transit: { ...chain.transit, includeDirect: true } }],
    });
    expect(members("⚡ 自动选择")).toEqual(["普通 01"]);
    expect(members("🔀 中转")).toEqual(["🔄 自动回退", ...transits, "DIRECT"]);
    expect(members("🔄 自动回退")).toEqual(transits);
    expect(members("🚪 落地")).toEqual(["Relay 6× 01"]);
  });
});
