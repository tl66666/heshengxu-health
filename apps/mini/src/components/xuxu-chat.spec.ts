import { describe, expect, it } from 'vitest';
import {
  classifyXuxuError,
  cloudChatMessages,
  createRuleReply,
  createUserMessage,
  quickQuestions,
  replySource,
} from './xuxu-chat.js';

describe('Xuxu chat contracts', () => {
  it('does not feed a failed local fallback into the next cloud request', () => {
    expect(cloudChatMessages([
      { id: 'user-1', role: 'user', text: '怎么调整睡眠？' },
      { id: 'assistant-error-1', role: 'assistant', text: '网络断开，本地建议' },
      { id: 'assistant-2', role: 'assistant', text: '固定起床时间' },
    ])).toEqual([
      { role: 'user', content: '怎么调整睡眠？' },
      { role: 'assistant', content: '固定起床时间' },
    ]);
  });
  it('provides demo-led quick questions', () => {
    expect(quickQuestions.map((item) => item.id)).toEqual(['sleep', 'diet', 'activity', 'water']);
    expect(quickQuestions.some((item) => /症状/.test(item.label))).toBe(false);
  });

  it('creates a user message and a bounded rule reply', () => {
    const message = createUserMessage('最近睡不好怎么办？');
    expect(message.role).toBe('user');
    expect(message.text).toContain('睡不好');
    expect(createRuleReply(message.text)).toContain('规律');
  });

  it('keeps medical requests in the safety boundary', () => {
    expect(createRuleReply('我胸痛是不是心脏病')).toContain('不能替代医生');
  });

  it('maps everyday questions to a visible knowledge source', () => {
    expect(replySource('外卖怎么吃更健康？')).toBe('日常饮食结构');
    expect(replySource('我想问问压力')).toBeUndefined();
  });

  it('distinguishes connection, authentication, and provider errors', () => {
    expect(classifyXuxuError(new Error('NETWORK_TIMEOUT'))).toBe('network');
    expect(classifyXuxuError(new Error('TypeError: Failed to fetch'))).toBe('network');
    expect(classifyXuxuError(new Error('UNAUTHORIZED [req]: login required'))).toBe('auth');
    expect(classifyXuxuError(new Error('SERVICE_UNAVAILABLE [req]: try later'))).toBe('service');
    expect(classifyXuxuError(new Error('unexpected'))).toBe('unknown');
  });
});
