import { describe, expect, it } from 'vitest'
import { declaredContentLength, estimateMinDurationMs } from '../src/main/tts/provider/integrity'

describe('estimateMinDurationMs', () => {
  it('空文本或全标点 → 0（编排器跳过时长校验）', () => {
    expect(estimateMinDurationMs('', 0)).toBe(0)
    expect(estimateMinDurationMs('   ', 0)).toBe(0)
    expect(estimateMinDurationMs('，。！？,.!?', 0)).toBe(0)
  })

  it('文本越长，时长下限越大', () => {
    const short = estimateMinDurationMs('你好', 0)
    const long = estimateMinDurationMs('你好'.repeat(20), 0)
    expect(long).toBeGreaterThan(short)
  })

  it('语速越快，时长下限越小', () => {
    const normal = estimateMinDurationMs('你好世界', 0)
    const fast = estimateMinDurationMs('你好世界', 100)
    expect(fast).toBeLessThan(normal)
  })

  it('极短文本不低于绝对下限 150ms，避免噪声误判', () => {
    expect(estimateMinDurationMs('你', 0)).toBeGreaterThanOrEqual(150)
    expect(estimateMinDurationMs('你', 100)).toBeGreaterThanOrEqual(150)
  })

  it('负语速（放慢）倍率夹取到 0.25 下限', () => {
    // rate -100 → (100-100)/100 = 0，夹取 0.25；下限应比正常语速更大（更慢 = 更长）
    expect(estimateMinDurationMs('你好世界', -100)).toBeGreaterThan(
      estimateMinDurationMs('你好世界', 0)
    )
  })
})

describe('declaredContentLength', () => {
  it('headers 缺失 / get 返回空 → NaN（不做传输校验）', () => {
    expect(declaredContentLength(undefined)).toBeNaN()
    expect(declaredContentLength(null)).toBeNaN()
    expect(declaredContentLength({})).toBeNaN()
    expect(declaredContentLength({ get: () => null })).toBeNaN()
    expect(declaredContentLength({ get: () => '' })).toBeNaN()
  })

  it('非法值（非数字 / 非正数）→ NaN', () => {
    expect(declaredContentLength({ get: () => 'abc' })).toBeNaN()
    expect(declaredContentLength({ get: () => '0' })).toBeNaN()
    expect(declaredContentLength({ get: () => '-5' })).toBeNaN()
  })

  it('合法 content-length → 数值（大小写不敏感的键由调用方保证传入小写）', () => {
    expect(declaredContentLength({ get: (n) => (n === 'content-length' ? '1024' : null) })).toBe(
      1024
    )
  })
})
