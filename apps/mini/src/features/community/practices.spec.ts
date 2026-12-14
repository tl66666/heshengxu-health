import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  checkPracticeToday,
  joinPractice,
  leavePractice,
  loadCommunityProgress,
  practices,
} from './practices.js';
import { getGuide } from '../version-answer/content.js';
import { readFileSync } from 'node:fs';
const pages = JSON.parse(readFileSync(new URL('../../pages.json', import.meta.url), 'utf8')) as {
  pages: { path: string }[];
};

let values: Map<string, unknown>;
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-14T12:00:00'));
  values = new Map([['heban.auth.user-id', 'alice']]);
  vi.stubGlobal('uni', {
    getStorageSync: (key: string) => values.get(key),
    setStorageSync: (key: string, value: unknown) =>
      values.set(key, JSON.parse(JSON.stringify(value))),
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('community personal practice flows', () => {
  it('joins, persists, records once per day, edits a note and reverses today', () => {
    joinPractice('water');
    joinPractice('water');
    expect(loadCommunityProgress().participations).toHaveLength(1);
    checkPracticeToday('water', '喝了一杯水');
    checkPracticeToday('water', '改成实际容量');
    expect(loadCommunityProgress().participations[0]?.dates).toEqual(['2026-12-14']);
    expect(loadCommunityProgress().participations[0]?.notes['2026-12-14']).toBe('改成实际容量');
    checkPracticeToday('water', '', true);
    expect(loadCommunityProgress().participations[0]?.dates).toEqual([]);
    expect(loadCommunityProgress().participations[0]?.notes).toEqual({});
  });
  it('isolates accounts and removes only the selected practice on exit', () => {
    joinPractice('water');
    joinPractice('meal');
    values.set('heban.auth.user-id', 'bob');
    expect(loadCommunityProgress().participations).toEqual([]);
    joinPractice('sleep');
    values.set('heban.auth.user-id', 'alice');
    leavePractice('water');
    expect(loadCommunityProgress().participations.map((p) => p.id)).toEqual(['meal']);
    values.set('heban.auth.user-id', 'bob');
    expect(loadCommunityProgress().participations.map((p) => p.id)).toEqual(['sleep']);
  });
  it('allows seven distinct days without demanding a streak and stops an eighth', () => {
    joinPractice('reading');
    for (const date of [14, 16, 17, 20, 21, 22, 24]) {
      vi.setSystemTime(new Date(`2026-12-${date}T12:00:00`));
      checkPracticeToday('reading', '完成自己的阅读');
    }
    expect(loadCommunityProgress().participations[0]?.dates).toHaveLength(7);
    vi.setSystemTime(new Date('2026-12-25T12:00:00'));
    expect(() => checkPracticeToday('reading', '')).toThrow('已完成七次');
  });
  it('rejects unknown practice IDs and does not fabricate completion after a write failure', () => {
    expect(() => joinPractice('missing')).toThrow();
    joinPractice('water');
    vi.stubGlobal('uni', {
      getStorageSync: (key: string) => values.get(key),
      setStorageSync: () => {
        throw new Error('quota');
      },
    });
    expect(() => checkPracticeToday('water', 'a'.repeat(500))).toThrow('quota');
    expect(loadCommunityProgress().participations[0]?.dates).toEqual([]);
  });
  it('every practice has an existing route and its guide links resolve', () => {
    const routes = new Set(pages.pages.map((page) => '/' + page.path));
    expect(practices.length).toBeGreaterThanOrEqual(12);
    for (const practice of practices) {
      const [path, query] = practice.route.split('?');
      expect(routes.has(path!)).toBe(true);
      if (query?.startsWith('id=')) expect(getGuide(query.slice(3))).not.toBeNull();
    }
  });
});
