import { typography, type TypeToken, type Typography } from "./tokens";

function scaleToken<T extends TypeToken>(token: T, scale: number): T {
  return {
    ...token,
    fontSize: Math.round(token.fontSize * scale),
    lineHeight: Math.round(token.lineHeight * scale),
  };
}

/** Scale every design-system type style for Dynamic Type / large content. */
export function scaleTypography(scale: number, base: Typography = typography): Typography {
  const safe = Number.isFinite(scale) && scale > 0 ? scale : 1;
  const out = {} as Record<keyof Typography, TypeToken>;
  for (const key of Object.keys(base) as (keyof Typography)[]) {
    out[key] = scaleToken(base[key], safe);
  }
  return out as Typography;
}
