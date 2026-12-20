interface MultiplierMatch {
  readonly value: number;
  readonly label: string;
}

// × 可紧贴地区代码，数字之间的 × 可能表示分辨率。英文 x 还要排除 MEGABOX 等单词结尾。
const PREFIX =
  /(?:倍率|(?:^|[^a-z\d.])x|(?:^|[^\d.])×)(?:\s*[:：])?\s*(\d+(?:\.\d+)?)(?![a-z\d.])/iu;
const SUFFIX =
  /(?:^|[^\d.])(\d+(?:\.\d+)?)\s*(?:倍(?!率(?:\s*[:：])?\s*\d)|[x×](?![a-z\d]|\s*[:：]))/iu;

/** 提取首个倍率；1 倍视为默认值，不写入重命名结果。 */
function extractMultiplier(name: string): MultiplierMatch | undefined {
  // 「3× 01」的 01 是序号；「01 x3」的倍率则由紧随 x 的数字给出。
  const prefix = PREFIX.exec(name);
  const suffix = SUFFIX.exec(name);
  const first = prefix && (!suffix || prefix.index < suffix.index) ? prefix : suffix;
  const raw = first?.[1];
  if (raw === undefined) return undefined;

  const value = Number(raw);
  if (!Number.isFinite(value) || value <= 0 || value === 1) return undefined;
  return { value, label: `${raw}×` };
}

export { extractMultiplier };
export type { MultiplierMatch };
