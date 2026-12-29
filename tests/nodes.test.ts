import { describe, expect, it } from "vitest";
import regions from "../data/regions.json" with { type: "json" };
import { identify, multiplierPattern, type NodeConfig } from "../src/nodes.ts";
import { regionCode, regionPattern } from "../src/regions.ts";
import { rename } from "../src/rename.ts";
import { parseNodes } from "../src/settings.ts";

const options: NodeConfig = {
  manualFrom: 4,
  regions: ["香港", "日本"],
  sources: {
    a: { alias: "A" },
    b: { alias: "B" },
    lab: { alias: "", role: "自建" },
    out: { role: "落地", alias: "" },
  },
  rename: {
    fields: ["region", "city", "role", "number", "source", "multiplier", "manual"],
    sep: " ",
    extraTags: ["A+B"],
    aliases: {
      protocol: {
        "VLESS+REALITY+Vision": "Reality-Vision",
        "VLESS+XHTTP+REALITY": "XHTTP-Reality",
        "VLESS+gRPC+TLS": "gRPC-TLS",
        "VLESS+WS+TLS": "WS-TLS",
      },
      line: { 专线: "专" },
      tags: { 三网优化: "三网" },
    },
  },
};

describe("地区和节点事实", () => {
  it("地区中文名、旗帜和筛选表达式能相互对应", () => {
    const common = ["香港", "日本", "美国", "台湾", "新加坡", "韩国"].map((name) => ({
      name,
      filter: new RegExp(regionPattern(name), "i"),
    }));
    for (const [code, [name = "", ...aliases]] of Object.entries(regions)) {
      expect(regionCode(name)).toBe(code);
      const { region, flag } = identify({ name });
      expect(region).toBe(name);
      const pattern = new RegExp(regionPattern(name), "i");
      for (const alias of [name, ...aliases, flag]) {
        expect(identify({ name: alias }).region, alias).toBe(name);
        expect(alias).toMatch(pattern);
        expect(
          common.some((r) => r.name !== name && r.filter.test(alias)),
          alias,
        ).toBe(false);
      }
    }
    expect(regionCode("未知")).toBe("");
  });

  it.each([
    ["中国香港", "香港", ""],
    ["Hong-Kong", "香港", ""],
    ["HKG01", "香港", ""],
    ["東京", "日本", "东京"],
    ["🇯🇵 Osaka", "日本", "大阪"],
    ["US 洛杉磯", "美国", "洛杉矶"],
    ["San Jose", "美国", "圣何塞"],
    ["獅城", "新加坡", ""],
    ["臺灣 TPE", "台湾", "台北"],
    ["KOR Seoul", "韩国", "首尔"],
    ["UK London", "英国", "伦敦"],
  ])("%s", (name, region, city) => {
    expect(identify({ name })).toMatchObject({ region, city });
    expect(name).toMatch(new RegExp(regionPattern(region), "i"));
  });

  it("不从协议、普通中转、家宽、未知来源或内嵌英文猜测地区或用途", () => {
    const node = {
      name: "VLESS-WS CN2 100GB 原生 家宽 中转 直连 business prelay exitus",
      _subName: "out",
    };
    expect(identify(node)).toMatchObject({ region: "", role: "ordinary", source: "" });
    expect(identify(node, options).role).toBe("exit");
    expect(identify({ name: "日本", _subName: "lab" }, options).role).toBe("self");
    for (const name of ["Relay", "[中转]", "自建"]) expect(identify({ name }).role).toBe("self");
    for (const name of ["Exit", "自建落地", "Relay EXIT"])
      expect(identify({ name }).role).toBe("exit");
  });

  it("检查含小数、前后缀与不同分隔符的倍率，两端在 4 倍分界处一致", () => {
    const expensive = new RegExp(multiplierPattern("[4-9]|[1-9][0-9]+"), "i");
    for (const [name, value] of [
      ["香港 0.5x", 0.5],
      ["香港 x0.5", 0.5],
      ["香港 3×", 3],
      ["香港 3.8x", 3.8],
      ["香港 4倍", 4],
      ["香港 4×IPLC", 4],
      ["香港 04x", 4],
      ["香港 x4", 4],
      ["香港 03 ×4", 4],
      ["香港 03 倍率:4", 4],
      ["香港 10X", 10],
      ["香港 倍率: 5.5", 5.5],
      ["香港.01.A.4x", 4],
      ["香港.01.0.5x", 0.5],
      ["香港.10.4.5x", 4.5],
      ["香港.01.4x", 4],
      ["香港-01-A-4x", 4],
      ["香港_01_A_4x", 4],
      ["香港 02 XHTTP", undefined],
    ] as const) {
      expect(identify({ name }).multiplier, name).toBe(value);
      expect(expensive.test(name), name).toBe((value ?? 0) >= 4);
    }
    expect(identify({ name: "ＨＫ０１　４Ｘ" })).toMatchObject({
      region: "香港",
      number: "01",
      multiplier: 4,
    });
  });
});

describe("重命名", () => {
  it("从原名区分同一订阅的厂商和档位，缺失时不借用订阅名或地址", () => {
    const input = [
      "自建 DMIT-US-PRO-WEE",
      "自建 dmit_US_EB",
      "自建 ＢＷＨ-us-Ｐｒｏ",
      "自建 DMIT-US-W1 09",
      "落地 VIRCS-US-VLESS-ENC",
      "落地 AAITR-US-SS2022",
      "落地 QQPW-US-VDS",
      "自建 US 未知",
    ].map((name) => ({
      name,
      _subName: "pool",
      _subDisplayName: "自建节点",
      server: "dmit-pro.example",
    }));
    const fields = "region,role,number,source,vendor,tier";
    const expected = [
      "美国 自建 01 DMIT WEE",
      "美国 自建 01 DMIT EB",
      "美国 自建 01 BWH Pro",
      "美国 自建 09 DMIT W1",
      "美国 落地 01 VIRCS",
      "美国 落地 01 AAITR",
      "美国 落地 01 QQPW",
      "美国 自建 01",
    ];
    const result = rename(input, options, { fields });
    expect(result.map((p) => p.name)).toEqual(expected);
    expect(
      rename(
        input.map(({ name }) => ({ name })),
        options,
        { fields },
      ).map((p) => p.name),
    ).toEqual(expected);
    expect(rename(result, options, { fields })).toEqual(result);
  });

  it("厂商和档位可以独立排列、改名、隐藏，只匹配完整标记", () => {
    const show = (name: string, fields = "region,vendor,tier") =>
      rename([{ name, _subDisplayName: "DMIT WEE" }], options, { fields, sep: "_" })[0]?.name;
    expect(show("美国 AS12345 VPS2 WEB PROXY")).toBe("美国");
    expect(show("美国 BWH Proxy W11")).toBe("美国_BWH");
    expect(show("美国 VPS-ASIA-Pro")).toBe("美国_VPS_Pro");
    expect(show("美国 AS W1")).toBe("美国_AS_W1");
    expect(show("美国 VIP Pro")).toBe("美国");
    expect(show("日本 搬瓦工 Pro", "tier,vendor")).toBe("Pro_BWH");
    expect(show("日本 搬瓦工 Pro", "vendor")).toBe("BWH");
    expect(show("日本 搬瓦工 Pro", "tier")).toBe("Pro");
    expect(show("美国 搬瓦工Pro")).toBe("美国_BWH_Pro");
    expect(show("甲骨文JP W1")).toBe("日本_Oracle_W1");
    const custom = structuredClone(options);
    custom.rename.aliases.vendor = { BWH: "搬瓦工" };
    custom.rename.aliases.tier = { Pro: "专业版" };
    expect(
      rename([{ name: "自建 BWH-日本-Pro" }], custom, { fields: "role,tier,vendor" })[0]?.name,
    ).toBe("自建 专业版 搬瓦工");
  });

  it("档位中的数字不占用编号或倍率，订阅标题不写成身份", () => {
    for (const [suffix, number] of [
      [".4x", "01"],
      [" ×4", "01"],
      [" 09 ×4", "09"],
      [" 倍率:4", "01"],
    ] as const) {
      const result = rename(
        [{ name: "香港 DMIT-W1" + suffix, _subDisplayName: "落地节点" }],
        options,
        {
          fields: "region,role,number,source,vendor,tier,multiplier",
        },
      )[0];
      expect(result?.name).toBe("香港 " + number + " DMIT W1 4x");
      expect(identify({ name: result?.name ?? "" })).toMatchObject({
        role: "ordinary",
        multiplier: 4,
      });
    }
  });

  it("自定义分隔符和字段顺序不改变倍率", () => {
    const high = new RegExp(multiplierPattern("[4-9]|[1-9][0-9]+"), "i");
    for (const fields of ["region,number,multiplier", "region,multiplier,number"]) {
      for (const sep of [".", "-", "_", " · "]) {
        for (const rate of [0.5, 3, 4, 4.5, 10]) {
          const name =
            rename([{ name: "香港 10 " + String(rate) + "倍" }], options, { fields, sep })[0]
              ?.name ?? "";
          expect(identify({ name }), name).toMatchObject({ number: "10", multiplier: rate });
          expect(high.test(name), name).toBe(rate >= 4);
        }
      }
    }
  });

  it("按子订阅用别名和用途，保留原始手选标记、协议字段、顺序及公告", () => {
    const nodes = [
      { name: "東京", _subName: "lab", type: "ss", udp: false },
      { name: "洛杉矶", _subName: "out", type: "trojan", tls: true },
      { name: "香港 01 4x", _subName: "a", port: 1000 },
      { name: "香港 01 4x", _subName: "b", port: 2000 },
      { name: "新加坡 1x 手动", _subName: "unmapped", _subDisplayName: "C" },
      { name: "香港 剩余 200GB 到期" },
    ];
    const original = structuredClone(nodes);
    const result = rename(nodes, options);
    expect(result.map((n) => n.name)).toEqual([
      "日本 东京 自建 01",
      "美国 洛杉矶 落地 01",
      "香港 01 A 4x",
      "香港 01 B 4x",
      "新加坡 01 C 手选",
      "香港 剩余 200GB 到期",
    ]);
    expect(result.map((node, i) => ({ ...node, name: nodes[i]?.name }))).toEqual(original);
    expect(nodes).toEqual(original);
    const exported = result.map(({ name }) => identify({ name }));
    expect(exported.map((n) => n.role)).toEqual([
      "self",
      "exit",
      "ordinary",
      "ordinary",
      "ordinary",
      "ordinary",
    ]);
    expect(exported[2]).toMatchObject({ manual: false, multiplier: 4 });
    expect(exported[4]?.manual).toBe(true);
    expect(exported[5]?.notice).toBe(true);
  });

  it("优先保留后面的原编号，隐藏来源后同名只给重名项补号", () => {
    const nodes = ["香港", "香港 01", "香港 03", "香港 03", "日本"].map((name) => ({ name }));
    expect(rename(nodes, options).map((n) => n.name)).toEqual([
      "香港 02",
      "香港 01",
      "香港 03",
      "香港 04",
      "日本 01",
    ]);
    const short = rename(
      [{ name: "香港", _subName: "a" }, { name: "香港", _subName: "b" }, { name: "日本" }],
      options,
      { fields: "region", sep: "-" },
    );
    expect(short.map((n) => n.name)).toEqual(["香港", "香港-01", "日本"]);
  });

  it("脚本参数仅覆盖字段和分隔符，协议从连接字段推导，字面标签可改名", () => {
    const node = {
      name: "Japan Tokyo 02 3x IPLC 游戏 IPv6",
      _subName: "a",
      type: "vless",
      network: "xhttp",
      "reality-opts": { "public-key": "demo" },
      tls: true,
    };
    const args = {
      fields: "flag,region,city,role,number,source,multiplier,manual,protocol,line,tags",
      sep: " · ",
      sources: {},
      manualFrom: 2,
    };
    expect(rename([node], options, args)[0]?.name).toBe(
      "🇯🇵 · 日本 · 东京 · 02 · A · 3x · XHTTP-Reality · IPLC · 游戏+IPv6",
    );
    const full = structuredClone(options);
    full.rename.aliases.protocol = {};
    expect(rename([node], full, { fields: ["protocol"] })[0]?.name).toBe("VLESS+XHTTP+REALITY");
    expect(
      rename([{ name: "香港 专线 三网优化 A+B" }], options, { fields: "line,tags" })[0]?.name,
    ).toBe("专 三网+A+B");
    const examples = [
      {
        name: "日本",
        type: "vless",
        network: "tcp",
        security: "reality",
        flow: "xtls-rprx-vision",
      },
      { name: "香港", type: "vless", network: "grpc", tls: true },
      { name: "韩国", type: "vless", network: "ws", tls: true },
    ];
    expect(rename(examples, options, { fields: "protocol" }).map((n) => n.name)).toEqual([
      "Reality-Vision",
      "gRPC-TLS",
      "WS-TLS",
    ]);
    expect(rename(examples, options, { fields: "type,transport,security,flow" })[0]?.name).toBe(
      "VLESS REALITY Vision",
    );
  });
});

it("构建时拒绝未知地区、错误角色、重复字段和非正整数门槛", () => {
  expect(parseNodes(options)).toEqual(options);
  for (const changes of [
    { regions: ["不存在"] },
    { regions: ["日本", "日本"] },
    { sources: { a: { role: "中转" } } },
    { rename: { ...options.rename, fields: ["region", "region"] } },
    { rename: { ...options.rename, fields: ["unknown"] } },
    { manualFrom: 0 },
    { manualFrom: 2.5 },
  ])
    expect(() => parseNodes({ ...options, ...changes })).toThrow();
});
