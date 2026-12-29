import { describe, expect, test } from "vitest";
import { groupIcons } from "../src/menus.ts";
import { parsePolicy } from "../src/policy.ts";
import { loonRules, parseLoonSources } from "../src/loon/rules.ts";
import { mihomoRules } from "../src/mihomo/rules.ts";

const panel = {
  probes: {
    auto: { interval: 300, tolerance: 50 },
    relay: { interval: 120 },
    mihomo: { url: "https://check.example/", "expected-status": 204, "relay-lazy": false },
    loon: { "relay-timeout-ms": 5000 },
  },
  menus: { 通用: ["地区", "DIRECT"] },
  groups: [
    { name: "甲", menu: "通用" },
    { name: "乙", menu: "通用" },
  ],
};
const files = { to: "甲", match: ["DOMAIN,files.a.example"] };
const site = { to: "乙", match: ["DOMAIN-SUFFIX,a.example"] };

describe("共享策略", () => {
  test("业务图标可省略或换源，地区和自动组共用自选或默认旗帜", () => {
    const custom = "https://img.example/icon.png?v=2&theme=color";
    const flag = "https://img.example/hk.png";
    const regions = ["香港", "英国"];
    const policy = parsePolicy(
      {
        ...panel,
        groups: [
          { name: "甲", menu: "通用", icon: custom },
          { name: "乙", menu: "通用" },
        ],
        "generated-icons": { 落地: custom, 香港: flag },
        routes: [files],
      },
      regions,
    );
    expect(groupIcons(policy, regions)).toEqual({
      甲: custom,
      落地: custom,
      香港: flag,
      香港自动: flag,
      英国: "https://flagcdn.com/w160/gb.png",
      英国自动: "https://flagcdn.com/w160/gb.png",
    });
  });

  test.each([
    {
      routes: [files, site],
      expected: ["DOMAIN,files.a.example,甲", "DOMAIN-SUFFIX,a.example,乙"],
    },
    {
      routes: [{ ...files, to: "乙" }, site],
      expected: ["DOMAIN,files.a.example,乙", "DOMAIN-SUFFIX,a.example,乙"],
    },
    {
      routes: [site, files],
      expected: ["DOMAIN-SUFFIX,a.example,乙", "DOMAIN,files.a.example,甲"],
    },
  ])("两端都按顺序输出 $expected", ({ routes, expected }) => {
    const policy = parsePolicy({ ...panel, routes });
    expect(mihomoRules(policy).rules).toEqual(expected);
    expect(loonRules(policy, {}).local.filter(Boolean)).toEqual(expected);
  });

  test("本地集合保留域名和 IP 条件，Loon 原位展开", () => {
    const payload = ["DOMAIN-SUFFIX,a.example", "IP-CIDR,192.0.2.24/32,no-resolve"];
    const policy = parsePolicy({
      ...panel,
      "rule-sets": { company_a: payload },
      routes: [files, { to: "乙", match: ["company_a"] }],
    });
    expect(mihomoRules(policy)).toEqual({
      rules: ["DOMAIN,files.a.example,甲", "RULE-SET,company_a,乙,no-resolve"],
      providers: { company_a: { type: "inline", behavior: "classical", payload } },
    });
    expect(loonRules(policy, {})).toEqual({
      local: [
        "DOMAIN,files.a.example,甲",
        "",
        "DOMAIN-SUFFIX,a.example,乙",
        "IP-CIDR,192.0.2.24/32,乙,no-resolve",
      ],
      remote: [],
    });
  });

  test("只有 IP 选项需要移位，同名主机保持原样", () => {
    const match = ["DOMAIN,no-resolve", "IP-CIDR6,2001:db8::/64,no-resolve", "GEOIP,CN,no-resolve"];
    const policy = parsePolicy({ ...panel, routes: [{ to: "甲", match }] });
    const expected = [
      "DOMAIN,no-resolve,甲",
      "IP-CIDR6,2001:db8::/64,甲,no-resolve",
      "GEOIP,CN,甲,no-resolve",
    ];
    expect(mihomoRules(policy).rules).toEqual(expected);
    expect(loonRules(policy, {}).local.filter(Boolean)).toEqual(expected);
  });

  test.each(["甲", "乙"])("切换到%s时，域名和 IP 一起跟随，Loon 只订阅一次", (to) => {
    const policy = parsePolicy({
      ...panel,
      routes: [
        {
          to,
          match: [
            "first",
            { mihomo: ["GEOSITE,sample", "GEOIP,sample,no-resolve"], loon: "sample" },
          ],
        },
        {
          to: "乙",
          match: [{ mihomo: "GEOIP,another,no-resolve", loon: ["another", "DOMAIN,nas"] }],
        },
      ],
    });
    const sources = parseLoonSources({
      another: { url: "https://a.example/3", tag: "三" },
      sample: { url: "https://a.example/2", tag: "二" },
      first: { url: "https://a.example/1", tag: "一" },
    });
    expect(mihomoRules(policy).rules).toEqual([
      `GEOSITE,first,${to}`,
      `GEOSITE,sample,${to}`,
      `GEOIP,sample,${to},no-resolve`,
      "GEOIP,another,乙,no-resolve",
    ]);
    expect(loonRules(policy, sources)).toEqual({
      local: ["DOMAIN,nas,乙"],
      remote: [
        `https://a.example/1, policy=${to}, tag=一, enabled=true`,
        `https://a.example/2, policy=${to}, tag=二, enabled=true`,
        ...(to === "乙" ? [] : [""]),
        "https://a.example/3, policy=乙, tag=三, enabled=true",
      ],
    });
  });

  test("按引用生成集合，仅一端使用的条件不进入另一端", () => {
    const ips = ["GEOIP,sample,no-resolve", "IP-CIDR,192.0.2.0/24,no-resolve"];
    const web = ["DOMAIN-WILDCARD,*.example", "AND,((DOMAIN,example),(DEST-PORT,80))"];
    const policy = parsePolicy({
      ...panel,
      "rule-sets": { ips, web, spare: ["DOMAIN,unused.example"] },
      routes: [{ to: "乙", match: [{ mihomo: "ips", loon: "web" }] }],
    });
    expect(mihomoRules(policy)).toEqual({
      rules: ["RULE-SET,ips,乙,no-resolve"],
      providers: { ips: { type: "inline", behavior: "classical", payload: ips } },
    });
    expect(loonRules(policy, {})).toEqual({ local: web.map((rule) => rule + ",乙"), remote: [] });
  });

  test("集合里有 IP 条件需要解析时，不为整个集合添加 no-resolve", () => {
    const policy = parsePolicy({
      ...panel,
      "rule-sets": { mixed: ["GEOIP,CN", "IP-CIDR,192.0.2.0/24,no-resolve"] },
      routes: [{ to: "乙", match: ["mixed"] }],
    });
    expect(mihomoRules(policy).rules).toEqual(["RULE-SET,mixed,乙"]);
    expect(loonRules(policy, {}).local).toEqual([
      "GEOIP,CN,乙",
      "IP-CIDR,192.0.2.0/24,乙,no-resolve",
    ]);
  });

  test("组合条件可以单独引用本地集合，远程提供者要与同名 GEOSITE 明确区分", () => {
    const groups = { ...panel, "rule-sets": { web: ["DOMAIN,a.example"] } };
    const rule = "AND,((NETWORK,TCP),(RULE-SET,web))";
    const policy = parsePolicy({ ...groups, routes: [{ to: "甲", match: [{ mihomo: rule }] }] });
    expect(mihomoRules(policy)).toEqual({
      rules: [rule + ",甲"],
      providers: { web: { type: "inline", behavior: "classical", payload: ["DOMAIN,a.example"] } },
    });
    expect(() => mihomoRules(policy, { web: {} })).toThrow("重名");
    const ambiguous = parsePolicy({ ...panel, routes: [{ to: "乙", match: ["files"] }] });
    expect(() => mihomoRules(ambiguous, { files: {} })).toThrow("RULE-SET,files");
  });

  test("保留逻辑条件的内层选项、连续的 UDP 回退以及两端各自的兜底", () => {
    const udp = "AND,((NETWORK,UDP),(DST-PORT,3478),(RULE-SET,voice,no-resolve))";
    const policy = parsePolicy({
      ...panel,
      routes: [
        { to: "乙", match: [{ mihomo: udp, loon: "voice" }] },
        { to: "REJECT", match: [{ mihomo: udp }] },
        { to: "甲", match: [{ mihomo: "RULE-SET,dl,no-resolve", loon: "DOMAIN,cdn.example" }] },
        { to: "乙", match: [{ mihomo: "MATCH", loon: "FINAL" }] },
        { to: "REJECT", match: [{ mihomo: "NETWORK,UDP" }] },
      ],
    });
    expect(mihomoRules(policy, { voice: {}, dl: {} }).rules).toEqual([
      udp + ",乙",
      udp + ",REJECT",
      "RULE-SET,dl,甲,no-resolve",
      "MATCH,乙",
      "NETWORK,UDP,REJECT",
    ]);
    expect(loonRules(policy, { voice: { url: "https://a.example/ip", tag: "语音" } })).toEqual({
      local: ["DOMAIN,cdn.example,甲", "", "FINAL,乙"],
      remote: ["https://a.example/ip, policy=乙, tag=语音, enabled=true"],
    });
  });
});

describe("构建时检查", () => {
  test.each(["Icon.png", "https://img.example/icon.png,interval=1"])("拒绝无效图标 %s", (icon) => {
    const config = { ...panel, routes: [files] };
    expect(() =>
      parsePolicy({ ...config, groups: [{ name: "甲", menu: "通用", icon }] }),
    ).toThrow();
    expect(() => parsePolicy({ ...config, "generated-icons": { 其他: icon } })).toThrow();
  });

  test("支持具体地区和前向引用，菜单变化不改变组顺序", () => {
    const menus = { 首选: ["美国", "地区", "乙"], 备用: ["其他", "REJECT"] };
    const groups = [
      { name: "甲", menu: "首选" },
      { name: "乙", menu: "备用" },
    ];
    expect(parsePolicy({ ...panel, menus, groups, routes: [files] }, ["美国"])).toMatchObject({
      menus,
      groups,
    });
    expect(() => parsePolicy({ ...panel, menus, groups, routes: [files] }, ["日本"])).toThrow(
      "美国",
    );
  });

  test.each([
    [{ groups: [{ name: "甲", menu: "不存在" }] }, "未知菜单"],
    [{ groups: [...panel.groups, ...panel.groups] }, "重名"],
    [{ menus: { 通用: ["DIRECT", "DIRECT"] } }, "重复候选"],
    [{ menus: { 通用: ["乙"] } }, "循环引用"],
    [{ routes: [{ ...files, to: "丙" }] }, "未知分流目标"],
    [{ routes: [{ to: "甲", match: [{ mihomo: "MATCH" }] }, files] }, "兜底"],
    [{ routes: [{ to: "甲", match: [{ loon: "FINAL" }] }, files] }, "兜底"],
    [{ routes: [{ to: "广告拦截", match: ["a"] }] }, "仅供 mihomo"],
    [
      {
        "rule-sets": { web: ["DOMAIN-WILDCARD,*.example"] },
        routes: [{ to: "甲", match: ["web"] }],
      },
      "不支持集合",
    ],
  ])("拒绝无效引用 %s", (change, error) => {
    expect(() => parsePolicy({ ...panel, routes: [files], ...change })).toThrow(error);
  });

  test.each([
    "DOMAIN,a.example,甲",
    "IP-CIDR,192.0.2.24/41",
    "IP-CIDR,256.0.0.0/8",
    "GEOIP,CN,DIRECT,no-resolve",
    "GEOIP,sample,no-resolve",
    "RULE-SET,company_a",
    { mihomo: "FINAL" },
    { loon: "MATCH" },
    { loon: "GEOSITE,example" },
    { mihomo: [] },
    {},
  ])("拒绝无效或跨端误用的条件 %s", (rule) => {
    expect(() => parsePolicy({ ...panel, routes: [{ to: "甲", match: [rule] }] })).toThrow();
  });

  test("行内列表漏引号时不能把关键字当成上游来源", () => {
    const match = [{ mihomo: ["GEOSITE", "sample", "GEOIP", "sample", "no-resolve"] }];
    expect(() => parsePolicy({ ...panel, routes: [{ to: "甲", match }] })).toThrow("加引号");
  });

  test("含客户端专属端口的逻辑条件不能跨端复用", () => {
    const input = { ...panel, routes: [{ to: "甲", match: ["web"] }] };
    const sets = { web: ["AND,((DOMAIN,a.example),(DEST-PORT,80))"] };
    expect(() => parsePolicy({ ...input, "rule-sets": sets })).toThrow("web");
  });

  test("Loon 来源需要完整可用的地址和名称，不能与本地集合冲突", () => {
    const routes = [{ to: "乙", match: ["sample"] }];
    const policy = parsePolicy({ ...panel, routes });
    expect(() => loonRules(policy, {})).toThrow("sample");
    for (const source of [
      { tag: "", url: "https://example.org" },
      { tag: "一,policy=DIRECT", url: "https://example.org" },
      { tag: "一", url: "file:///test" },
      { tag: "一", url: "https://example.org/a,policy=DIRECT" },
    ]) {
      expect(() => parseLoonSources({ sample: source })).toThrow();
    }
    const conflict = parsePolicy({
      ...panel,
      routes,
      "rule-sets": { sample: ["DOMAIN,site.example"] },
    });
    const sources = parseLoonSources({ sample: { tag: "一", url: "https://example.org" } });
    expect(() => loonRules(conflict, sources)).toThrow("重名");
  });
});
