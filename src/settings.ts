import { z } from "zod";
import { renameFields } from "./nodes.ts";
import { regionCode } from "./regions.ts";

const text = z.string().trim().min(1);
const aliases = z.record(text, z.string());
const distinct = (values: string[]) => new Set(values).size === values.length;
const settings = z.strictObject({
  manualFrom: z.int().positive(),
  regions: z
    .array(text.refine((name) => regionCode(name) !== "", "未知地区"))
    .min(1)
    .refine(distinct, "地区重复"),
  sources: z.record(
    text,
    z.strictObject({
      alias: z.string().optional(),
      role: z.enum(["自建", "落地"]).optional(),
    }),
  ),
  rename: z.strictObject({
    fields: z.array(z.enum(renameFields)).min(1).refine(distinct, "字段重复"),
    sep: z.string(),
    extraTags: z.array(text),
    aliases: z.strictObject({
      protocol: aliases,
      line: aliases,
      tags: aliases,
      vendor: aliases.optional(),
      tier: aliases.optional(),
    }),
  }),
});

export type NodeConfig = z.infer<typeof settings>;

// 仅构建阶段校验，发布的脚本无需携带 Zod。
export function parseNodes(value: unknown): NodeConfig {
  return settings.parse(value);
}
