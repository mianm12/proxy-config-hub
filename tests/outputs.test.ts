import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, test } from "vitest";
import { parse } from "yaml";
import { z } from "zod";
import { parsePolicy } from "../src/policy.ts";
import { parseNodes } from "../src/settings.ts";
import { regionCode } from "../src/regions.ts";
import { groupIcons } from "../src/menus.ts";
import { groupNodes, type GroupPlan } from "../src/mihomo/groups.ts";

const read = (file: string) => readFileSync(file, "utf8");
const rename = read("dist/rename.js");
const main = read("dist/mihomo.js");
const loon = read("dist/loon.lcf");
const nodes = parseNodes(parse(read("config/nodes.yaml")));
const policy = parsePolicy(parse(read("config/policy.yaml")), nodes.regions);
const proxy = z.looseObject({ name: z.string() });
const list = z.array(proxy);
const profile = z.looseObject({
  "proxy-groups": z.array(
    z.object({
      name: z.string(),
      icon: z.url({ protocol: /^https$/ }).optional(),
      proxies: z.array(z.string()).optional(),
      use: z.array(z.string()).optional(),
      hidden: z.boolean().optional(),
    }),
  ),
  "proxy-providers": z.record(z.string(), z.object({ payload: list.nonempty() })).default({}),
  proxies: list.default([]),
  rules: z.array(z.string()).nonempty(),
});

function run(code: string, input: unknown, args?: unknown): unknown {
  const context = args === undefined ? { input } : { input, $arguments: args };
  return structuredClone(runInNewContext(code, context, { timeout: 3000 }));
}

const raw = z.object({ proxies: list }).parse(parse(read("tests/fixtures/nodes.yaml")));
const exported = list
  .parse(run(rename + "\noperator(input)", raw.proxies))
  .map((n) => Object.fromEntries(Object.entries(n).filter(([k]) => !k.startsWith("_"))));
const result = run(main + "\nmain(input)", { proxies: exported });
const config = profile.parse(result);
const groups = config["proxy-groups"];
const names = groups.map((g) => g.name);
const filters = new Map(
  [...loon.matchAll(/^(\w+) = NameRegex, FilterKey = "\(\?i\)(.+)"$/gm)].map(
    (m) => [m[1], new RegExp(m[2] ?? "(?!)", "iu")] as const,
  ),
);

function loonRows(section: string) {
  return (
    (loon.split("[" + section + "]")[1] ?? "")
      .split(/^\[/m)[0]
      ?.split("\n")
      .filter((line) => line && !line.startsWith("#")) ?? []
  );
}

describe("实际发布文件", () => {
  test("厂商与档位来自原名，脱离订阅后靠身份区分中转和末端", () => {
    const raw = [
      { name: "自建 DMIT-US-PRO-WEE", _subDisplayName: "自建节点" },
      { name: "落地 DMIT-US-EB", _subDisplayName: "落地节点" },
    ];
    const formatted = list.parse(
      run(rename + "\noperator(input)", raw, {
        fields: "region,role,number,vendor,tier",
        sep: " ",
      }),
    );
    const clean = formatted.map(({ name }) => ({ name }));
    expect(clean.map((p) => p.name)).toEqual(["美国 自建 01 DMIT WEE", "美国 落地 01 DMIT EB"]);
    const built = profile.parse(run(main + "\nmain(input)", { proxies: clean }));
    expect(built.proxies).toEqual([clean[0], { ...clean[1], "dialer-proxy": "中转" }]);
    expect(filters.get("relays")?.test(clean[0]?.name ?? "")).toBe(true);
    expect(filters.get("exits")?.test(clean[1]?.name ?? "")).toBe(true);
  });

  test("脚本只需标准 JS，宿主单参、双参和 YAML 预览语义相同", () => {
    const input = { proxies: structuredClone(exported) };
    expect(run(main + '\nmain(input, "设备配置名")', input)).toEqual(result);
    expect(input.proxies).toEqual(exported);
    expect(parse(read("preview/mihomo.yaml"), { merge: true })).toEqual(result);
    expect(exported.map((n) => n["server"])).toEqual(raw.proxies.map((n) => n["server"]));
    expect(new Set(exported.map((n) => n["name"])).size).toBe(exported.length);
  });

  test("脚本顶端可直接编辑，链接参数优先", () => {
    const sample = [{ name: "日本 03 3x", _subName: "A" }];
    const editable =
      rename +
      '\n OPTIONS.rename.fields=["region","number"]; OPTIONS.rename.sep="-"; operator(input)';
    expect(run(editable, sample)).toMatchObject([{ name: "日本-03" }]);
    expect(run(editable, sample, { fields: "region,number,multiplier", sep: "_" })).toMatchObject([
      { name: "日本_03_3x" },
    ]);
    const region = nodes.regions[0] ?? "";
    const input = { proxies: [{ name: region + " 3x" }] };
    const code = main + "\n OPTIONS.manualFrom=4; main(input)";
    const key = regionCode(region).toLowerCase();
    expect(profile.parse(run(code, input))["proxy-providers"][key]?.payload).toEqual(input.proxies);
    expect(
      profile.parse(run(code, input, { manualFrom: "3" }))["proxy-providers"][key + "_manual"]
        ?.payload,
    ).toEqual(input.proxies);
  });

  test("代理组和节点池可以全部解析，菜单顺序与输入一致", () => {
    const known = new Set([
      ...names,
      ...config.proxies.map((n) => n.name),
      "REJECT",
      "DIRECT",
      "PASS",
    ]);
    const visible = groups.filter((g) => !g.hidden).map((g) => g.name);
    expect(new Set(names).size).toBe(names.length);
    expect(groups.find((g) => g.name === "GLOBAL")?.proxies).toEqual(visible);
    for (const group of groups) {
      const items = group.proxies ?? [];
      expect(items.length + (group.use?.length ?? 0)).toBeGreaterThan(0);
      for (const p of items) expect(known.has(p), group.name + " → " + p).toBe(true);
      for (const key of group.use ?? []) expect(config["proxy-providers"][key]).toBeDefined();
    }
    const active = policy.groups.map((g) => g.name);
    expect(names.filter((n) => active.includes(n))).toEqual(active);
    const all = [...nodes.regions, "其他"];
    for (const { name, menu, icon } of policy.groups) {
      const expected = [...new Set(policy.menus[menu]?.flatMap((p) => (p === "地区" ? all : [p])))];
      expect(loon.split("\n")).toContain(
        name + " = select," + expected.join(",") + (icon ? ",img-url=" + icon : ""),
      );
      const selected = expected.filter((p) => known.has(p));
      if (name === "默认代理" && !known.has("自动选择") && !known.has("自建"))
        selected.unshift("REJECT");
      expect(groups.find((g) => g.name === name)?.proxies).toEqual(
        selected.length ? [...new Set(selected)] : ["REJECT"],
      );
    }
  });

  test("两端同组同图，地区自动沿用旗帜，代理链保持原样", () => {
    const icons = groupIcons(policy, nodes.regions);
    for (const group of groups) expect(group.icon, group.name).toBe(icons[group.name]);
    for (const row of loonRows("Proxy Group")) {
      const [name = ""] = row.split(" = ");
      const icon = icons[name === "落地节点" ? "落地" : name];
      expect(row.split(",img-url=").slice(1), name).toEqual(icon ? [icon] : []);
    }
    expect(loon).toMatch(/^落地 = 中转,落地节点, udp=true$/m);
  });

  test("同一批导出名称在 Loon 和 Mihomo 中归属相同", () => {
    for (const [key, source] of Object.entries(config["proxy-providers"])) {
      const tag = key.replace(/_manual$/, "");
      for (const node of source.payload) {
        expect(filters.get(tag)?.test(node.name), node.name).toBe(true);
        expect(!!filters.get(tag + "_auto")?.test(node.name)).toBe(tag === key && key !== "other");
      }
    }
    for (const node of config.proxies) {
      const filter = node["dialer-proxy"] === "中转" ? "exits" : "relays";
      expect(filters.get(filter)?.test(node.name), node.name).toBe(true);
    }
  });

  test("Loon 所有过滤器按名称筛选，不限定订阅来源", () => {
    const lines = loon.match(/^\w+ = NameRegex,.*$/gm) ?? [];
    expect(lines).toHaveLength(nodes.regions.length * 2 + 3);
    expect(filters.size).toBe(lines.length);
  });

  test("Loon 过滤器支持原名、本次门槛、手选和特殊身份", () => {
    for (const region of nodes.regions) {
      const key = regionCode(region).toLowerCase();
      const auto = filters.get(key + "_auto");
      const threshold = String(nodes.manualFrom);
      const wide = threshold.replace(/\d/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0xfee0));
      for (const mark of [
        threshold + "x",
        threshold + "×IPLC",
        wide + "倍",
        threshold + "Ｘ",
        "手选",
      ]) {
        const n = region + "_" + mark;
        expect(filters.get(key)?.test(n), n).toBe(true);
        expect(auto?.test(n), n).toBe(false);
      }
      for (const mark of ["未标", "0.5x", "3×", "4倍", "10x"]) {
        expect(auto?.test(region + " " + mark), mark).toBe(
          mark === "未标" || parseFloat(mark) < nodes.manualFrom,
        );
      }
      for (const mark of ["公告", "剩余流量", "自建", "落地"])
        expect(filters.get(key)?.test(region + mark)).toBe(false);
    }
  });

  test("Loon 策略、订阅过滤器与代理链互相引用有效", () => {
    const lines = [...loonRows("Proxy Group"), ...loonRows("Proxy Chain")];
    const labels = lines.map((line) => line.split(" = ")[0]);
    expect(new Set(labels).size).toBe(lines.length);
    const known = new Set(["DIRECT", "REJECT", ...labels, ...filters.keys()]);
    for (const line of lines) {
      const fields = line
        .slice(line.indexOf("=") + 1)
        .split(",")
        .map((field) => field.trim());
      expect(fields.length).toBeGreaterThan(1);
      for (const item of fields) {
        if (!item.includes("=") && !["select", "url-test", "fallback"].includes(item))
          expect(known.has(item), line).toBe(true);
      }
    }
    for (const rule of loonRows("Remote Rule"))
      expect(known.has(/, policy=([^,]+)/.exec(rule)?.[1]), rule).toBe(true);
    for (const rule of loonRows("Rule"))
      expect(
        known.has(
          rule
            .replace(/,no-resolve$/, "")
            .split(",")
            .at(-1),
        ),
        rule,
      ).toBe(true);
  });

  test("发布文件只携带公共设置，样例节点只出现在预览", () => {
    for (const file of [rename, main, loon])
      expect(file).not.toMatch(/demo-hk|192\.0\.2\.11|\/Users\/|BEGIN .*PRIVATE KEY/);
    expect(loon).not.toMatch(/\{\{|\}\}/);
    expect(loon).toMatch(
      /^Main = https:\/\/example\.com\/[^,\n]+,parser-enabled=false,enabled=false$/m,
    );
    expect(loon).toMatch(/^FINAL,/m);
    expect(config.rules.some((r) => r.startsWith("MATCH,"))).toBe(true);
  });

  test("输入为空、名称冲突、已有代理链或混合来源时原样保留并提示", () => {
    const one = { name: "日本 01" };
    for (const input of [
      {},
      { proxies: [] },
      { proxies: [one, one] },
      { proxies: [{ name: "自建" }] },
      { proxies: [{ name: "落地 01" }] },
      { proxies: [one, { "dialer-proxy": "via", name: "落地" }] },
      { proxies: [one], "proxy-providers": { live: { type: "http" } } },
    ]) {
      const code =
        main + "\nlet warning='';console.warn=s=>warning=s; [main(input)===input,!!warning]";
      expect(run(code, input)).toEqual([true, true]);
    }
  });
});

describe("模拟订阅增删", () => {
  const plan: GroupPlan = {
    icons: {},
    regions: [
      { name: "香港", code: "hk" },
      { name: "日本", code: "jp" },
    ],
    menus: [{ name: "默认代理", proxies: ["自动选择", "自建", "落地", "地区"] }],
    probes: { auto: {}, health: {}, relay: {} },
    ads: false,
  };
  const select = (...items: string[]) =>
    groupNodes(
      items.map((name) => ({ name })),
      plan,
      4,
    );
  test("中转保持原序，自建独立选择，落地仅作为第二跳", () => {
    const relays = ["自建 B", "自建 A"];
    const data = select("香港 01", ...relays, "美国 落地", "日本 落地");
    expect(data?.groups.find((g) => g.name === "自建")?.proxies).toEqual(relays);
    expect(data?.groups.find((g) => g.name === "中转")?.proxies).toEqual(["自动中转", ...relays]);
    expect(data?.groups.find((g) => g.name === "自动中转")).toMatchObject({
      type: "fallback",
      proxies: relays,
    });
    expect(data?.top.slice(2)).toEqual(
      ["美国 落地", "日本 落地"].map((name) => ({ name, "dialer-proxy": "中转" })),
    );
    expect(data?.providers["hk"]?.payload).toEqual([{ name: "香港 01" }]);
  });
  test("只有手选时等待用户选择，不生成空自动或无效链路", () => {
    const data = select("日本手选", "日本 4x", "英国", "香港公告", "美国落地");
    expect(data?.groups.map((g) => g.name)).toEqual(["默认代理", "日本", "其他", "GLOBAL"]);
    expect(data?.groups[0]?.proxies).toEqual(["REJECT", "日本", "其他"]);
    expect(data?.providers["jp_manual"]?.payload).toHaveLength(2);
    expect(data?.top).toEqual([]);
    expect(select("美国落地")).toBeUndefined();
    expect(select("自建 B")?.groups.map((g) => g.name)).toEqual(["默认代理", "自建", "GLOBAL"]);
  });
  test("没有特殊节点时按原名分区，未知地区保留在其他", () => {
    const data = select("HK 03 3x", "HK 04 4倍", "日本 x10", "东京", "线路甲");
    expect(data?.groups[0]?.proxies).toEqual(["自动选择", "香港", "日本", "其他"]);
    expect(data?.groups.find((g) => g.name === "自动选择")?.use).toEqual(["hk", "jp"]);
    expect(data?.groups.find((g) => g.name === "香港")?.use).toEqual(["hk", "hk_manual"]);
    expect(data?.providers["other"]?.payload).toEqual([{ name: "线路甲" }]);
  });
});
