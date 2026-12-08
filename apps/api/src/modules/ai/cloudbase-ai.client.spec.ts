import { afterEach, describe, expect, it, vi } from 'vitest';
import { CloudBaseAiClient, CloudBaseAiError } from './cloudbase-ai.client.js';

describe('CloudBaseAiClient', () => {
  afterEach(() => vi.unstubAllEnvs());
  it('sends the configured model and bearer key to the gateway', async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({ choices: [{ message: { content: '你好，今天也照顾好自己。' } }] }),
        {
          status: 200,
          headers: { 'content-type': 'application/json' },
        },
      ),
    );
    const client = new CloudBaseAiClient({
      baseUrl: 'https://env.api.tcloudbasegateway.com/v1/ai/cloudbase/',
      apiKey: 'secret',
      textModel: 'hy3',
      fetcher,
    });
    await expect(client.generateText([{ role: 'user', content: '你好' }])).resolves.toContain(
      '照顾',
    );
    expect(fetcher).toHaveBeenCalledWith(
      'https://env.api.tcloudbasegateway.com/v1/ai/cloudbase/chat/completions',
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: 'Bearer secret' }),
        body: expect.stringContaining('"model":"hy3"'),
      }),
    );
  });

  it('does not expose provider response details for an upstream failure', async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ error: { code: 'BAD_KEY', message: 'secret key value' } }), {
        status: 401,
      }),
    );
    const client = new CloudBaseAiClient({
      baseUrl: 'https://env.test',
      apiKey: 'secret',
      fetcher,
    });
    await expect(client.generateText([{ role: 'user', content: 'x' }])).rejects.toMatchObject({
      status: 401,
    });
    await expect(client.generateText([{ role: 'user', content: 'x' }])).rejects.not.toThrow(
      'secret key value',
    );
  });

  it('uses the CloudBase SDK adapter for growth-plan credentials', async () => {
    const sdkInvoker = vi.fn().mockResolvedValue('来自成长计划模型');
    const client = new CloudBaseAiClient({
      auth: {
        mode: 'cloudbase-sdk',
        envId: 'tl-d2ghzbl1p09ccaae3',
        secretId: 'AKIDexample',
        secretKey: 'secret-example',
      },
      sdkInvoker,
      textModel: 'hy3',
    });

    await expect(client.generateText([{ role: 'user', content: '你好' }])).resolves.toBe(
      '来自成长计划模型',
    );
    expect(sdkInvoker).toHaveBeenCalledWith({
      model: 'hy3',
      thinking: { type: 'disabled' },
      messages: [{ role: 'user', content: '你好' }],
      auth: {
        mode: 'cloudbase-sdk',
        envId: 'tl-d2ghzbl1p09ccaae3',
        secretId: 'AKIDexample',
        secretKey: 'secret-example',
      },
    });
  });

  it('fails clearly when credentials are missing', async () => {
    const client = new CloudBaseAiClient({ fetcher: vi.fn() as typeof fetch });
    await expect(client.generateText([{ role: 'user', content: 'x' }])).rejects.toBeInstanceOf(
      CloudBaseAiError,
    );
  });

  it('uses the production-validated GLM vision model by default', () => {
    const client = new CloudBaseAiClient({
      auth: { mode: 'gateway', apiKey: 'vision-key' },
    });
    expect(client.visionModel).toBe('glm-4.6v');
  });
});

describe('text response latency policy', () => {
  afterEach(() => vi.unstubAllEnvs());
  it('disables Hy3 reasoning for everyday chat, with an explicit opt-in for deeper answers', async () => {
    const fetcher = vi.fn<typeof fetch>().mockImplementation(
      async () =>
        new Response(JSON.stringify({ choices: [{ message: { content: '收到' } }] }), {
          status: 200,
        }),
    );
    const client = new CloudBaseAiClient({
      baseUrl: 'https://ai.example.test',
      apiKey: 'test-key',
      textModel: 'hy3',
      fetcher,
    });
    await client.generateText([{ role: 'user', content: '你好' }]);
    expect(JSON.parse(String(fetcher.mock.calls[0]?.[1]?.body))).toMatchObject({
      thinking: { type: 'disabled' },
    });
    vi.stubEnv('CLOUDBASE_AI_TEXT_THINKING', 'enabled');
    await client.generateText([{ role: 'user', content: '你好' }]);
    expect(JSON.parse(String(fetcher.mock.calls[1]?.[1]?.body))).toMatchObject({
      thinking: { type: 'enabled' },
    });
  });

  it('does not send Hy3-only parameters to other text models or vision requests', async () => {
    const fetcher = vi.fn<typeof fetch>().mockImplementation(
      async () =>
        new Response(JSON.stringify({ choices: [{ message: { content: '收到' } }] }), {
          status: 200,
        }),
    );
    const client = new CloudBaseAiClient({
      baseUrl: 'https://ai.example.test',
      apiKey: 'test-key',
      textModel: 'another-model',
      fetcher,
    });
    await client.generateText([{ role: 'user', content: '你好' }]);
    await client.analyzeImage({ dataUrl: 'data:image/png;base64,test', prompt: '识别菜品' });
    for (const call of fetcher.mock.calls)
      expect(JSON.parse(String(call[1]?.body))).not.toHaveProperty('thinking');
  });
});
