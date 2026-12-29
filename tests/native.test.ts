import { describe, expect, test } from "vitest";
import { loonProfile } from "../src/loon/profile.ts";
import { compose } from "../src/mihomo/main.ts";
import { mihomoPlan } from "../src/mihomo/plan.ts";
import { parsePolicy } from "../src/policy.ts";
import type { NodeConfig } from "../src/settings.ts";

const nodes: NodeConfig = {
  regions: ["日本"],
  manualFrom: 3,
  sources: {},
  rename: {
    fields: ["region"],
    sep: " ",
    extraTags: [],
    aliases: { protocol: {}, line: {}, tags: {}, vendor: {}, tier: {} },
  },
};
const panel = {
  menus: { 普通: ["地区"], 业务: ["默认代理", "DIRECT"] },
  groups: [
    { name: "默认代理", menu: "普通" },
    { name: "示例", menu: "业务" },
  ],
  probes: {
    auto: { interval: 420, tolerance: 35 },
    relay: { interval: 60 },
    mihomo: { url: "https://probe.example/check", "expected-status": 200, "relay-lazy": true },
    loon: { "relay-timeout-ms": 3000 },
  },
};
const end = { to: "示例", match: [{ mihomo: "MATCH", loon: "FINAL" }] };
const policy = parsePolicy({ ...panel, routes: [end] });
const base = {
  "mixed-port": 8000,
  "proxy-groups": [{ name: "默认代理", type: "select", proxies: ["REJECT"] }],
  rules: ["MATCH,默认代理"],
  dns: { enable: true },
  tun: { enable: false },
  sniffer: {},
};
const lcf =
  "[General]\n# [Rule]\nip-mode = v4-only\n\n[Rule]\n# 拒绝兜底\nFINAL,REJECT\n\n[Host]\na.example = 192.0.2.1\n";

describe("原生底稿与生成配置", () => {
  test("仅保留底稿里的固定参数，正式分组、分流和测速来自当前策略与节点", () => {
    const plan = mihomoPlan(base, policy, nodes.regions);
    const result = compose(
      { proxies: [{ name: "日本 01" }, { name: "自建 01" }, { name: "落地 01" }] },
      plan,
      nodes.manualFrom,
    );
    expect(result).toMatchObject({
      "mixed-port": 8000,
      dns: base.dns,
      tun: base.tun,
      rules: ["MATCH,示例"],
      "proxy-providers": {
        jp: {
          "health-check": {
            interval: 420,
            url: "https://probe.example/check",
            "expected-status": 200,
          },
        },
      },
    });
    expect(result).toHaveProperty(
      "proxy-groups",
      expect.arrayContaining([
        { name: "默认代理", type: "select", proxies: ["日本"] },
        { name: "示例", type: "select", proxies: ["默认代理", "DIRECT"] },
        expect.objectContaining({ name: "日本自动", tolerance: 35, "expected-status": 200 }),
        expect.objectContaining({
          name: "自动中转",
          interval: 60,
          lazy: true,
          "expected-status": 200,
        }),
      ]),
    );
    const loon = loonProfile(lcf.replaceAll("\n", "\r\n"), nodes, policy, {});
    expect(loon).toContain("[General]\r\n# [Rule]\r\nip-mode = v4-only");
    expect(loon).toContain("默认代理 = select,日本,其他\r\n示例 = select,默认代理,DIRECT");
    expect(loon).toContain("日本自动 = url-test,jp_auto,interval = 420,tolerance = 35");
    expect(loon).toContain("自动中转 = fallback,relays,interval = 60,max-timeout = 3000");
    expect(loon).toContain("[Rule]\r\nFINAL,示例");
    expect(loon).not.toContain("FINAL,REJECT");
    expect(loon).toContain("[Host]\r\na.example = 192.0.2.1");
  });

  test("缺少任何一端的兜底时不能交付半份配置", () => {
    const partial = parsePolicy({
      ...panel,
      routes: [{ to: "示例", match: ["DOMAIN,service.example"] }],
    });
    expect(() => mihomoPlan(base, partial, [])).toThrow("兜底");
    expect(() => loonProfile(lcf, nodes, partial, {})).toThrow("兜底");
  });

  test.each([
    "[Remote Rule]",
    "[Proxy Group]",
    "[proxy  chain]",
    "[Remote Filter] # 自动",
    "[Rule]",
  ])("拒绝 Loon 底稿中另写的 %s 段", (section) => {
    expect(() => loonProfile(lcf + section, nodes, policy, {})).toThrow("loon.lcf");
  });

  test("Loon 底稿不能丢掉额外手写的规则", () => {
    const extra = lcf.replace("FINAL,REJECT", "DOMAIN,x.example,DIRECT\nFINAL,REJECT");
    expect(() => loonProfile(extra, nodes, policy, {})).toThrow("policy.yaml");
    expect(() => loonProfile("[General]\n", nodes, policy, {})).toThrow("[Rule]");
  });

  test.each([
    {
      "proxy-groups": [
        ...base["proxy-groups"],
        { name: "手写", type: "select", proxies: ["DIRECT"] },
      ],
    },
    { rules: ["DOMAIN,x.example,DIRECT", ...base.rules] },
    { proxies: [{ name: "手写" }] },
    { "proxy-providers": { 自用: {} } },
  ])("拒绝静默覆盖 Mihomo 底稿的 %s", (change) => {
    expect(() => mihomoPlan({ ...base, ...change }, policy, [])).toThrow(Object.keys(change)[0]);
  });

  test("检查外部提供者的出口与组合条件中的引用", () => {
    const download = parsePolicy({
      ...panel,
      routes: [{ to: "示例", match: [{ mihomo: "AND,((GEOSITE,test),(RULE-SET,files))" }] }, end],
    });
    expect(() => mihomoPlan(base, download, [])).toThrow("files");
    const provider = { "rule-providers": { files: { proxy: "默认代理" } } };
    expect(mihomoPlan({ ...base, ...provider }, download, []).providers).toEqual(
      provider["rule-providers"],
    );
    expect(() =>
      mihomoPlan({ ...base, "rule-providers": { files: { proxy: "未知" } } }, download, []),
    ).toThrow("未知策略组");
  });
});
