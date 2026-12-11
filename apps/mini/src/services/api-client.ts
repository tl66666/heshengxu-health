import type { ApiFailure, ApiSuccess } from '../../../../packages/contracts/src/index.js';

type ApiResponse<T> = {
  statusCode: number;
  data: ApiSuccess<T> | ApiFailure;
};

type ApiTransport = <T>(request: {
  url: string;
  method: 'GET' | 'PUT' | 'POST' | 'PATCH' | 'DELETE';
  data?: unknown;
}) => Promise<ApiResponse<T>>;

export function createApiClient({ baseUrl, request }: { baseUrl: string; request: ApiTransport }) {
  async function send<T>(
    method: 'GET' | 'PUT' | 'POST' | 'PATCH' | 'DELETE',
    path: string,
    data?: unknown,
  ): Promise<T> {
    const response = await request<T>({ url: `${baseUrl}${path}`, method, data });
    if (response.statusCode === 204) return undefined as T;
    if (response.statusCode >= 200 && response.statusCode < 300 && response.data && typeof response.data === 'object' && 'data' in response.data) {
      return response.data.data;
    }

    const failure = (response.data as Partial<ApiFailure> | null)?.error;
    const code = typeof failure?.code === 'string' ? failure.code : `HTTP_${response.statusCode}`;
    const message = typeof failure?.message === 'string' ? failure.message : '请求暂时未完成，请稍后重试';
    const requestId = typeof failure?.requestId === 'string' && failure.requestId.trim() && !/^(undefined|null)$/iu.test(failure.requestId)
      ? ` [${failure.requestId}]`
      : '';
    throw new Error(`${code}${requestId}: ${message}`);
  }

  return {
    async get<T>(path: string): Promise<T> {
      return send<T>('GET', path);
    },
    async update<T>(path: string, data: unknown): Promise<T> {
      return send<T>('PUT', path, data);
    },
    async post<T>(path: string, data: unknown): Promise<T> {
      return send<T>('POST', path, data);
    },
    async patch<T>(path: string, data: unknown): Promise<T> {
      return send<T>('PATCH', path, data);
    },
    async delete<T>(path: string): Promise<T> {
      return send<T>('DELETE', path);
    },
  };
}
