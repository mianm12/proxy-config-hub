import { describe, expect, it } from "vitest";

import type { RuntimeSectionIr } from "../../../src/compiler/ir/project-ir.ts";
import { applyRuntimePlan } from "../../../src/runtime/override/runtime-plan.ts";
import { matchesSelector } from "../../../src/runtime/override/selectors.ts";
import { validateDynamicOutput } from "../../../src/runtime/override/validate-output.ts";

describe("override runtime", () => {
  it("按 overlay、replace、if-absent 语义应用配置且不修改输入", () => {
    const input = { mode: "global", tun: false, dns: { enable: false } };
    const snapshot = structuredClone(input);
    const plan: RuntimeSectionIr[] = [
      { target: "root", apply: "overlay", value: { mode: "rule", mixed: true } },
      { target: "dns", apply: "replace", value: { enable: true } },
      { target: "tun", apply: "if-absent", value: { enable: true } },
      { target: "profile", apply: "if-absent", value: { store: true } },
    ];

    expect(applyRuntimePlan(input, plan)).toEqual({
      mode: "rule",
      mixed: true,
      tun: false,
      dns: { enable: true },
      profile: { store: true },
    });
    expect(input).toEqual(snapshot);
  });

  it("按字段补全保留显式 false、空数组和嵌套对象，不递归合并且不修改输入", () => {
    const input = {
      tun: { enable: false, stack: "gvisor", "dns-hijack": [], nested: { host: true } },
    };
    const snapshot = structuredClone(input);
    const plan: RuntimeSectionIr[] = [
      {
        target: "tun",
        apply: "if-absent",
        perField: true,
        value: {
          enable: true,
          stack: "mixed",
          "dns-hijack": ["any:53"],
          "auto-route": true,
          nested: { preset: true },
        },
      },
    ];
    const output = applyRuntimePlan(input, plan);

    expect(output["tun"]).toEqual({ ...input.tun, "auto-route": true });
    expect(output["tun"]).not.toBe(input.tun);
    expect(input).toEqual(snapshot);
    expect(applyRuntimePlan({}, plan)["tun"]).toEqual(plan[0]?.value);
  });

  it.each([null, false, [], "invalid"])("按字段补全拒绝非对象配置节 %j", (tun) => {
    expect(() =>
      applyRuntimePlan({ tun }, [
        { target: "tun", apply: "if-absent", perField: true, value: { enable: true } },
      ]),
    ).toThrow("OVERRIDE_RUNTIME_SECTION_INVALID");
  });

  it("关键词选择器支持 any、all 和排除词，正则选择器保持显式", () => {
    expect(
      matchesSelector("自建-中转-01", {
        kind: "keywords",
        anyName: ["中转", "Transit"],
        allNames: [],
        excludeNames: ["XHTTP"],
      }),
    ).toBe(true);
    expect(
      matchesSelector("自建-中转-01", {
        kind: "keywords",
        anyName: [],
        allNames: ["自建", "中转"],
        excludeNames: [],
      }),
    ).toBe(true);
    expect(
      matchesSelector("自建-中转-01", {
        kind: "keywords",
        anyName: [],
        allNames: ["自建", "落地"],
        excludeNames: [],
      }),
    ).toBe(false);
    expect(
      matchesSelector("Transit-XHTTP-01", {
        kind: "keywords",
        anyName: ["Transit"],
        allNames: [],
        excludeNames: ["xhttp", "Hysteria"],
      }),
    ).toBe(false);
    expect(
      matchesSelector("自建-直连-HYSTERIA-01", {
        kind: "keywords",
        anyName: [],
        allNames: ["自建", "直连"],
        excludeNames: ["XHTTP", "hysteria"],
      }),
    ).toBe(false);
    expect(
      matchesSelector("Relay-Landing-01", { kind: "regex", pattern: "landing", flags: "i" }),
    ).toBe(true);
  });

  it("动态输出拒绝不存在的策略组成员", () => {
    expect(() => {
      validateDynamicOutput(
        [{ name: "代理", type: "select", proxies: ["不存在"] }],
        {},
        ["MATCH,代理"],
        [{ name: "节点", type: "socks5" }],
        "代理",
        false,
      );
    }).toThrow("引用了不存在的成员");
  });

  it.each([
    ["缺少保护", ["MATCH,代理"]],
    ["替换保护", ["MATCH,代理", "NETWORK,UDP,DIRECT"]],
    ["重复 MATCH", ["MATCH,代理", "MATCH,代理", "NETWORK,UDP,REJECT"]],
    ["错误出口", ["MATCH,DIRECT", "NETWORK,UDP,REJECT"]],
  ] as const)("开启 UDP 保护时拒绝异常兜底顺序：%s", (_name, rules) => {
    expect(() => {
      validateDynamicOutput([], {}, rules, [], "代理", true);
    }).toThrow(/UDP 拒绝规则|MATCH/);
  });
});
