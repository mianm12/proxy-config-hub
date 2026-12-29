import labels from "../data/labels.json" with { type: "json" };
import regionNames from "../data/regions.json" with { type: "json" };
import cityNames from "../data/cities.json" with { type: "json" };

// 地区全称源于 CLDR 49.0，许可见 data/UNICODE-LICENSE.txt。每组第一项用于显示。
const cities: Record<string, Record<string, string[]>> = cityNames;
const codes = new Map<string, string>();
const entries = new Map<string, { region: string; city: string; flag: string }>();
const specific = new Map(Object.entries(labels.regionPatterns));
const patterns = new Map<string, string>();
const vocabulary: string[] = [];

function token(word: string) {
  return word.toLowerCase().replace(/[ -]/g, "");
}

function pattern(word: string) {
  const literal = word.replace(/[.*+?^$(){}|[\]\\]/g, "\\$&").replace(/ /g, "[ -]?");
  // 独立筛选时保护容易歧义的地区名、线路名和流量单位。
  return (
    specific.get(word) ?? (/^[a-z]/i.test(word) ? "(?<![a-z])" + literal + "(?![a-z])" : literal)
  );
}

for (const [code, names] of Object.entries(regionNames)) {
  const region = names[0] ?? "";
  const flag = Array.from(code, (c) => String.fromCodePoint(0x1f1e6 + c.charCodeAt(0) - 65)).join(
    "",
  );
  // 地区名称中的全角括号既要匹配原名，也要匹配 JS 归一化后的文本。
  const words = [...new Set(names.flatMap((word) => [word, word.normalize("NFKC")])), flag];
  codes.set(region, code);
  for (const word of words) entries.set(token(word), { region, city: "", flag });
  for (const [city, aliases] of Object.entries(cities[code] ?? {})) {
    for (const word of [city, ...aliases]) {
      words.push(word);
      entries.set(token(word), { region, city, flag });
    }
  }
  patterns.set(region, "(?:" + words.map(pattern).join("|") + ")");
  vocabulary.push(...words);
}

export function regionCode(name: string): string {
  return codes.get(name) ?? "";
}

export function regionPattern(name: string): string {
  return patterns.get(name) ?? "(?!)";
}

// 较长的名称先匹配，例如「中国香港」优先于「中国」。
const places = new RegExp(
  vocabulary
    .sort((a, b) => b.length - a.length)
    .map(pattern)
    .join("|"),
  "gi",
);

export function locate(name: string) {
  let result = { region: "", city: "", flag: "" };
  const rest = name.replace(places, (word) => {
    const place = entries.get(token(word));
    if (place && (!result.region || (place.region === result.region && place.city))) result = place;
    return " ";
  });
  return { ...result, rest };
}
