/**
 * 合成完整性独立先验：不依赖服务端自宣告的截断检测工具集。
 *
 * Edge 流式路径有三重校验（turn.end 收尾信号 / serverEndMs 宣告终点 / WordBoundary 逐词文本），
 * 但 Azure / Google 是一次性 REST 响应——没有 turn.end，也没有词边界——三项全部被绕过，
 * 截断的音频只要能解码出非空 PCM 就会被编排器当作完整并永久落盘缓存。
 * 本模块为这类「无服务端元数据」的 provider 提供两项独立先验：
 *   1. 传输层：服务端宣告的 Content-Length 与实际收到字节数的一致性；
 *   2. 内容层：解码后音频时长与文本字符数的合理性下限（estimateMinDurationMs）。
 */

/** 去除空白与全部标点/符号，仅保留文字与数字（字数统计用） */
function stripSymbols(s: string): string {
  return s.replace(/[\s\p{P}\p{S}]/gu, '')
}

/** 语速百分比偏移 → 语速倍率（rate 0 → 1.0、+100 → 2.0，与各 provider 的映射一致） */
function rateMultiplier(ratePercent: number): number {
  return Math.max(0.25, (100 + ratePercent) / 100)
}

/**
 * 可信的最快语速上限（字符/秒）：用于推导最小时长下限。
 * 中文自然语速约 5 字符/秒，英文更密（约 13–15 字符/秒）；再叠加用户拉满 +100%（2x）。
 * 取 25 作为跨语言、全速率下的保守上限——宁可漏报轻度截断，也绝不能误报正常朗读，
 * 否则正常片段会陷入重试循环。配合传输层 Content-Length 校验覆盖被漏报的截断。
 */
const MAX_PLAUSIBLE_CHARS_PER_SEC = 25

/** 极短文本的绝对时长下限（毫秒）：低于此值对任何可读文本都属异常 */
const ABSOLUTE_MIN_MS = 150

/** 解码时长与下限比较时的容差（毫秒），规避解码舍入与尾部静音裁剪带来的噪声 */
export const DURATION_FLOOR_TOLERANCE_MS = 50

/**
 * 估算单片段音频的「最小时长下限」（毫秒）。
 *
 * 返回 0 表示文本无有效字符（全空白/标点），调用方应跳过时长校验。
 * 编排器据此判定：解码实际时长 < 该下限 - 容差 ⇒ 几乎可以肯定是服务端或传输截断。
 */
export function estimateMinDurationMs(text: string, ratePercent: number): number {
  const chars = stripSymbols(text).length
  if (chars === 0) return 0
  const maxCharsPerSec = MAX_PLAUSIBLE_CHARS_PER_SEC * rateMultiplier(ratePercent)
  const floorMs = (chars / maxCharsPerSec) * 1000
  return Math.max(floorMs, ABSOLUTE_MIN_MS)
}

/** 从响应头解析服务端宣告的 Content-Length（字节）；缺失/非法时返回 NaN */
export function declaredContentLength(
  headers: { get?: (name: string) => string | null } | undefined | null
): number {
  const raw = headers?.get?.('content-length')
  if (raw == null || raw === '') return NaN
  const n = Number(raw)
  return Number.isFinite(n) && n > 0 ? n : NaN
}
