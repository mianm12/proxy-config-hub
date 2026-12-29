import { runInNewContext } from "node:vm";
import {
  Document,
  isMap,
  isPair,
  isSeq,
  isScalar,
  parse,
  visit,
  type YAMLMap,
  type YAMLSeq,
} from "yaml";
import { z } from "zod";
import { identify, type ProxyNode } from "./nodes.ts";

const list = z.array(z.looseObject({ name: z.string() })).min(1);
const profile = z.looseObject({
  "proxy-groups": z.array(z.looseObject({ name: z.string(), use: z.array(z.string()).optional() })),
  "proxy-providers": z.record(z.string(), z.looseObject({ payload: list })).optional(),
});

function format(data: unknown) {
  const doc = new Document(data, { aliasDuplicateObjects: false });
  doc.commentBefore = " Mihomo · 本地预览。以下节点使用文档地址，仅供查看和验收。";
  const comments: Record<string, string> = {
    "proxy-groups": " 业务可独立选线。默认首选第一项，客户端可记住上次选择。",
    "geodata-mode": " 地理数据库与更新",
    "rule-providers": " 规则集",
    rules: " 从上往下匹配。PASS 继续按原有业务分流。",
    tun: " 按设备开启 TUN",
    dns: " DNS",
    sniffer: " 嗅探",
    "proxy-providers": " 普通线路按地区归类，_manual 和 other 只供手选。",
    proxies: " 自建可单跳复用，落地通过中转出站。",
  };
  if (isMap(doc.contents))
    for (const pair of doc.contents.items) {
      if (!isScalar(pair.key)) continue;
      const key = String(pair.key.value);
      if (comments[key]) {
        pair.key.spaceBefore = true;
        pair.key.commentBefore = comments[key];
      }
    }
  // 只把重复的菜单、测速和 DNS 设置变成引用。宿主自行转存时仍能展开使用。
  const shared = new Map<string, YAMLMap | YAMLSeq>();
  let menu = 0;
  visit(doc, {
    Pair(_, pair) {
      if (!isScalar(pair.key)) return;
      const key = String(pair.key.value);
      const value = pair.value;
      if (!isMap(value) && !isSeq(value)) return;
      let kind = "";
      if (key === "health-check") kind = "health";
      else if (isSeq(value) && value.items.every(isScalar)) {
        if (key === "proxies" && value.items.length > 1) kind = "menu";
        else if (key.includes("nameserver") || key.startsWith("geosite:")) kind = "dns";
      }
      if (!kind) return;
      const signature = kind + JSON.stringify(value.toJSON());
      const first = shared.get(signature);
      if (first)
        pair.value = doc.createAlias(
          first,
          first.anchor ?? (kind === "menu" ? "menu_" + String(++menu) : kind),
        );
      else shared.set(signature, value);
    },
    Seq(_, seq, path) {
      // 内联分流条件逐条换行，短菜单和 DNS 列表仍放在一行。
      const parent = path.at(-1);
      if (isPair(parent) && isScalar(parent.key) && parent.key.value === "payload") return;
      if (seq.items.length <= 20 && seq.items.every(isScalar)) seq.flow = true;
    },
    Map(_, map) {
      if (map.has("server") || map.has("ports")) map.flow = true;
    },
  });
  return doc.toString({ lineWidth: 0, flowCollectionPadding: false });
}

export function preview(rename: string, main: string, fixture: string) {
  const data = z.object({ proxies: list }).parse(parse(fixture));
  const run = (code: string, input: unknown): unknown =>
    runInNewContext(code, { input: structuredClone(input) }, { timeout: 5000 });
  const renamed = list.parse(run(rename + "\n;operator(input)", data.proxies));
  const proxies = renamed.map(
    (node) =>
      Object.fromEntries(Object.entries(node).filter(([key]) => !key.startsWith("_"))) as ProxyNode,
  );
  const result = structuredClone(run(main + "\n;main(input)", { proxies }));
  const config = profile.parse(result);
  const automatic = new Set(
    config["proxy-groups"]
      .find((g) => g.name === "自动选择")
      ?.use?.flatMap((key) => config["proxy-providers"]?.[key]?.payload.map((n) => n.name) ?? []),
  );
  const names = proxies.map((node, i) => {
    const { role, multiplier, region } = identify(node);
    const route =
      role === "self"
        ? "自建 / 中转"
        : role === "exit"
          ? "落地"
          : automatic.has(node.name)
            ? "自动 + 手选"
            : "手选";
    return [
      String(data.proxies[i]?.name) + " → " + node.name,
      region || "其他",
      multiplier !== undefined ? String(multiplier) + "x" : "未标",
      route,
    ].join("  |  ");
  });
  return {
    "nodes.txt": ["原名 → 导出名称  |  地区  |  倍率  |  实际分组", ...names, ""].join("\n"),
    "mihomo.yaml": format(result),
  };
}
