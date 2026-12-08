import { beforeEach, describe, expect, it, vi } from 'vitest';
import { chatWithXuxu, type XuxuApiMessage } from './xuxu.service.js';
const { post } = vi.hoisted(() => ({ post: vi.fn() }));
vi.mock('../../services/mini-api.js', () => ({ createMiniApiClient: () => ({ post }) }));
describe('xuxu service', () => {
  beforeEach(() => {
    post
      .mockReset()
      .mockResolvedValue({ message: { role: 'assistant', content: '收到' }, model: 'hy3' });
  });
  it('sends conversation messages to the API', async () => {
    await expect(chatWithXuxu([{ role: 'user', content: '今天有点累' }])).resolves.toMatchObject({
      model: 'hy3',
    });
  });
  it('keeps the newest question and only sends the history window accepted by the server', async () => {
    const messages: XuxuApiMessage[] = Array.from({ length: 31 }, (_, i) => ({
      role: i % 2 === 0 ? 'user' : 'assistant',
      content: '消息' + i,
    }));
    await chatWithXuxu(messages);
    expect(post).toHaveBeenCalledWith('/xuxu/chat', { messages: messages.slice(-12) });
    expect(messages).toHaveLength(31);
  });
});
