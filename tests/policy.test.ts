import { describe, expect, test } from "vitest";
import { parsePolicy } from "../src/policy.ts";
import { loonRules } from "../src/loon/rules.ts";
import { mihomoRules } from "../src/mihomo/rules.ts";

const panel = {
  menus: { 通用: ["地区", "DIRECT"] },
  groups: [
    { name: "甲", menu: "通用" },
    { name: "乙", menu: "通用" },
  ],
};
const files = { to: "甲", match: ["DOMAIN,files.a.example"] };
const site = { to: "乙", match: ["DOMAIN-SUFFIX,a.example"] };

describe("共享策略", () => {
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
    expect(mihomoRules(policy, {}).rules).toEqual(expected);
    expect(loonRules(policy, {}, []).local).toEqual(expected);
  });

  test("本地集合保留域名和 IP 条件，Loon 原位展开", () => {
    const payload = ["DOMAIN-SUFFIX,a.example", "IP-CIDR,192.0.2.24/32,no-resolve"];
    const policy = parsePolicy({
      ...panel,
      "rule-sets": { company_a: payload },
      routes: [files, { to: "乙", match: ["company_a"] }],
    });
    expect(mihomoRules(policy, {})).toEqual({
      rules: ["DOMAIN,files.a.example,甲", "RULE-SET,company_a,乙,no-resolve"],
      providers: { company_a: { type: "inline", behavior: "classical", payload } },
    });
    expect(loonRules(policy, {}, [])).toEqual({
      local: [
        "DOMAIN,files.a.example,甲",
        "DOMAIN-SUFFIX,a.example,乙",
        "IP-CIDR,192.0.2.24/32,乙,no-resolve",
      ],
      remote: [],
    });
  });

  test("只有 IP 选项需要移位，同名主机保持原样", () => {
    const match = ["DOMAIN,no-resolve", "IP-CIDR6,2001:db8::/64,no-resolve"];
    const policy = parsePolicy({ ...panel, routes: [{ to: "甲", match }] });
    const expected = ["DOMAIN,no-resolve,甲", "IP-CIDR6,2001:db8::/64,甲,no-resolve"];
    expect(mihomoRules(policy, {}).rules).toEqual(expected);
    expect(loonRules(policy, {}, []).local).toEqual(expected);
  });

  test("两端按同一顺序选择来源，远程模板顺序和标签不决定目标", () => {
    const policy = parsePolicy({
      ...panel,
      routes: [
        { to: "甲", match: ["private", "telegram", { loon: "IP-CIDR,192.0.2.0/24,no-resolve" }] },
        { to: "乙", match: ["facebook", "twitter", "download"] },
        { to: "甲", match: ["github", "netflix"] },
      ],
    });
    expect(mihomoRules(policy, {}).rules).toEqual([
      "GEOSITE,private,甲",
      "GEOIP,private,甲,no-resolve",
      "GEOSITE,telegram,甲",
      "GEOIP,telegram,甲,no-resolve",
      "GEOIP,facebook,乙,no-resolve",
      "GEOIP,twitter,乙,no-resolve",
      "RULE-SET,download,乙",
      "GEOSITE,github,甲",
      "GEOSITE,netflix,甲",
      "GEOIP,netflix,甲,no-resolve",
    ]);
    const templates = [
      "netflix",
      "github",
      "twitter",
      "download",
      "telegram",
      "facebook",
      "private",
    ].map((source) => `https://a.example/${source},policy={{${source}}},tag=表-${source}`);
    expect(loonRules(policy, { private: ["DOMAIN,nas,{{private}}"] }, templates)).toEqual({
      local: ["DOMAIN,nas,甲", "IP-CIDR,192.0.2.0/24,甲,no-resolve"],
      remote: [
        "https://a.example/private,policy=甲,tag=表-private",
        "https://a.example/telegram,policy=甲,tag=表-telegram",
        "https://a.example/facebook,policy=乙,tag=表-facebook",
        "https://a.example/twitter,policy=乙,tag=表-twitter",
        "https://a.example/download,policy=乙,tag=表-download",
        "https://a.example/github,policy=甲,tag=表-github",
        "https://a.example/netflix,policy=甲,tag=表-netflix",
      ],
    });
  });

  test("按原生位置插入语音、下载和兜底，同一条件的 UDP 回退必须保留", () => {
    const policy = parsePolicy({
      ...panel,
      routes: [
        { native: "ads" },
        { native: "chatgpt_voice", to: "乙" },
        files,
        { native: "steam", to: "甲" },
        { native: "final" },
      ],
    });
    const voice = "AND,((NETWORK,UDP),(DST-PORT,3478),(RULE-SET,chatgpt_voice,no-resolve))";
    const mihomo = mihomoRules(policy, {
      ads: ["GEOSITE,category-ads-all,广告拦截"],
      chatgpt_voice: [voice + ",{{to}}", voice + ",REJECT"],
      steam: ["RULE-SET,game_download,{{to}}", "GEOSITE,steam,乙"],
      final: ["MATCH,乙", "NETWORK,UDP,REJECT"],
    });
    expect(mihomo.rules).toEqual([
      "GEOSITE,category-ads-all,广告拦截",
      voice + ",乙",
      voice + ",REJECT",
      "DOMAIN,files.a.example,甲",
      "RULE-SET,game_download,甲",
      "GEOSITE,steam,乙",
      "MATCH,乙",
      "NETWORK,UDP,REJECT",
    ]);
    expect(
      loonRules(
        policy,
        {
          steam: ["DOMAIN,cdn.a.example,{{to}}", "DOMAIN,store.a.example,乙"],
          final: ["FINAL,甲"],
        },
        [
          "https://a.example/dl,policy={{game_download}}",
          "https://a.example/ip,policy={{chatgpt_voice}}",
        ],
      ),
    ).toEqual({
      local: [
        "DOMAIN,files.a.example,甲",
        "DOMAIN,cdn.a.example,甲",
        "DOMAIN,store.a.example,乙",
        "FINAL,甲",
      ],
      remote: ["https://a.example/ip,policy=乙", "https://a.example/dl,policy=甲"],
    });
  });
});

describe("构建时检查", () => {
  test("支持具体地区和前向引用，菜单变化不改变组顺序", () => {
    const menus = { 首选: ["美国", "地区", "乙"], 备用: ["其他", "REJECT"] };
    const groups = [
      { name: "甲", menu: "首选" },
      { name: "乙", menu: "备用" },
    ];
    expect(parsePolicy({ menus, groups, routes: [files] }, ["美国"])).toMatchObject({
      menus,
      groups,
    });
    expect(() => parsePolicy({ menus, groups, routes: [files] }, ["日本"])).toThrow("美国");
  });

  test.each([
    [{ groups: [{ name: "甲", menu: "不存在" }] }, "未知菜单"],
    [{ groups: [...panel.groups, ...panel.groups] }, "重名"],
    [{ menus: { 通用: ["DIRECT", "DIRECT"] } }, "重复候选"],
    [{ menus: { 通用: ["乙"] } }, "循环引用"],
    [{ routes: [{ ...files, to: "丙" }] }, "未知分流目标"],
    [{ routes: [{ native: "ads" }, { native: "ads" }] }, "重复的原生规则"],
    [{ routes: [{ native: "final" }, files] }, "末尾"],
  ])("拒绝无效引用 %s", (change, error) => {
    expect(() => parsePolicy({ ...panel, routes: [files], ...change })).toThrow(error);
  });

  test.each([
    "DOMAIN,a.example,甲",
    "IP-CIDR,192.0.2.24/41",
    "IP-CIDR,256.0.0.0/8",
    "RULE-SET,company_a",
    "chatgpt_voice",
    "game_download",
  ])("拒绝无效条件 %s", (rule) => {
    expect(() => parsePolicy({ ...panel, routes: [{ to: "甲", match: [rule] }] })).toThrow();
  });

  test("原生片段和远程模板都需要有效标识及目标", () => {
    const policy = parsePolicy({
      ...panel,
      routes: [{ to: "乙", match: ["github"] }, { native: "final" }],
    });
    const source = "https://a.example/list,policy={{github}}";
    expect(() => mihomoRules(policy, {})).toThrow("缺少原生规则");
    expect(() => mihomoRules(policy, { final: ["MATCH,丙"] })).toThrow("未知分流目标");
    expect(() => mihomoRules(policy, { final: ["MATCH,{{target}}"] })).toThrow("未解析");
    expect(() => loonRules(policy, {}, [])).toThrow("缺少 Loon 远程规则");
    expect(() => loonRules(policy, {}, [source, source])).toThrow("重复");
    expect(() => loonRules(policy, {}, [source + ",tag={{unknown}}"])).toThrow("未解析");
  });
});
