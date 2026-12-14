import { userStorageKey } from '../auth/user-storage.js';

export type Practice = {
  id: string;
  title: string;
  category: string;
  icon: string;
  duration: string;
  summary: string;
  steps: string[];
  route: string;
};
export const practices: Practice[] = [
  {
    id: 'water',
    title: '把喝水记起来',
    category: '日常',
    icon: 'water',
    duration: '1 分钟',
    summary: '记下实际喝下的一杯水，不追求越多越好。',
    steps: ['选择自己常用的杯子。', '在饮水页记录实际容量。', '回看今天的记录，按自己的情况安排。'],
    route: '/pages/water/WaterPage',
  },
  {
    id: 'meal',
    title: '认真记录一餐',
    category: '饮食',
    icon: 'meal',
    duration: '3 分钟',
    summary: '从真实吃下的一餐开始，允许估算与修改。',
    steps: ['选今天的一餐。', '使用相机或食物库记录。', '核对食物和份量，再确认保存。'],
    route: '/pages/food-summary/FoodSummaryPage',
  },
  {
    id: 'walk',
    title: '给久坐一个间歇',
    category: '活动',
    icon: 'activity',
    duration: '按需安排',
    summary: '在适合自己的时间起身活动，留下真实记录。',
    steps: ['选一个方便起身的时间。', '按身体情况散步或轻松活动。', '记录实际完成的活动和时长。'],
    route: '/pages/activity/ActivityDetailPage',
  },
  {
    id: 'sleep',
    title: '读懂自己的睡眠',
    category: '恢复',
    icon: 'sleep',
    duration: '2 分钟',
    summary: '记录昨夜的睡眠，不用一晚的数据评价自己。',
    steps: ['回想昨夜入睡和起床时间。', '记下大致时长和感受。', '观察几天后，再找适合的小调整。'],
    route: '/pages/sleep/SleepDetailPage',
  },
  {
    id: 'mood',
    title: '给心情留一页',
    category: '恢复',
    icon: 'mood',
    duration: '2 分钟',
    summary: '选择接近此刻的感受，给自己留一句话。',
    steps: ['停下来，留意现在的感受。', '在心情页选择一个词。', '愿意的话，写下一句给自己的话。'],
    route: '/pages/mood/MoodDetailPage',
  },
  {
    id: 'reading',
    title: '从阅读到一件小事',
    category: '成长',
    icon: 'journal',
    duration: '5 分钟',
    summary: '读一篇有出处的指南，把一个想法用起来。',
    steps: [
      '在精选阅读里找当前需要的主题。',
      '读完一篇，查看原始出处。',
      '选一个适合自己的行动，加入安排。',
    ],
    route: '/pages/version-answer/VersionAnswerPage',
  },
  {
    id: 'focus',
    title: '留一段专注时间',
    category: '成长',
    icon: 'journal',
    duration: '10 分钟',
    summary: '一次只做一件够小的事，结束后留下一点成果。',
    steps: ['写清这十分钟要完成什么。', '暂时放下无关提醒。', '结束时检查成果，记下一步。'],
    route: '/pages/version-answer/GuidePage?id=life-focus',
  },
  {
    id: 'strength',
    title: '从一次力量练习开始',
    category: '活动',
    icon: 'activity',
    duration: '按计划安排',
    summary: '按经验和身体情况选择动作，关注完成过程。',
    steps: [
      '先在薄肌中心设置适合的安排。',
      '按动作说明选择自己能完成的难度。',
      '记录实际训练；不适时停止并调整。',
    ],
    route: '/pages/lean-muscle/LeanMusclePage?tab=training',
  },
  {
    id: 'time',
    title: '给时间做个小盘点',
    category: '成长',
    icon: 'plan',
    duration: '5 分钟',
    summary: '看一眼今天的时间去向，减少一件不必要的重复。',
    steps: ['回想今天花时间最多的三件事。', '找出一项可以简化的重复。', '明天只尝试一个小改动。'],
    route: '/pages/version-answer/GuidePage?id=life-time',
  },
  {
    id: 'security',
    title: '照顾好一个重要账号',
    category: '成长',
    icon: 'journal',
    duration: '5 分钟',
    summary: '核对恢复方式与登录记录，不在这里填写密码。',
    steps: [
      '选择一个重要账号。',
      '在对应官方应用核对登录和恢复方式。',
      '记录自己完成了哪些检查即可。',
    ],
    route: '/pages/version-answer/GuidePage?id=life-security',
  },
  {
    id: 'plan',
    title: '安排明天的一件小事',
    category: '日常',
    icon: 'plan',
    duration: '3 分钟',
    summary: '给一个具体行动留出位置，让明天容易开始。',
    steps: [
      '选一个自己真正需要的行动。',
      '写清何时、在哪里开始。',
      '在计划页安排，并回看执行情况。',
    ],
    route: '/pages/plan/PlanPage',
  },
  {
    id: 'learn',
    title: '把学习用在一个场景里',
    category: '成长',
    icon: 'journal',
    duration: '10 分钟',
    summary: '从要解决的问题出发，完成一个能检查的小成果。',
    steps: [
      '写下一个真实使用场景。',
      '只学完成它所需要的一小段。',
      '做出成果，再决定下一步学什么。',
    ],
    route: '/pages/version-answer/GuidePage?id=life-learn',
  },
];

export type Participation = {
  id: string;
  joinedOn: string;
  dates: string[];
  notes: Record<string, string>;
};
export type CommunityProgress = { version: 1; participations: Participation[] };
const KEY = 'heban.community-practice.v1';
export function communityDay() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
function validDay(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/u.test(value)) return false;
  const time = Date.parse(value + 'T00:00:00Z');
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value;
}
export function loadCommunityProgress(): CommunityProgress {
  const stored = uni.getStorageSync(userStorageKey(KEY)) as Partial<CommunityProgress> | null;
  const today = communityDay();
  const seen = new Set<string>();
  const entries = stored?.version === 1 && Array.isArray(stored.participations) ? stored.participations : [];
  return {
    version: 1,
    participations: entries.flatMap((item) => {
      if (
        !item ||
        !practices.some((p) => p.id === item.id) ||
        seen.has(item.id) ||
        !validDay(item.joinedOn) ||
        item.joinedOn > today
      )
        return [];
      seen.add(item.id);
      const dates = [
        ...new Set(
          (Array.isArray(item.dates) ? item.dates : []).filter(
            (day) => validDay(day) && day >= item.joinedOn && day <= today,
          ),
        ),
      ]
        .sort()
        .slice(0, 7);
      const notes = Object.fromEntries(
        dates.map((day) => [
          day,
          typeof item.notes?.[day] === 'string' ? item.notes[day].slice(0, 240) : '',
        ]),
      );
      return [{ id: item.id, joinedOn: item.joinedOn, dates, notes }];
    }),
  };
}
function save(progress: CommunityProgress) {
  uni.setStorageSync(userStorageKey(KEY), progress);
  return progress;
}
export function joinPractice(id: string) {
  if (!practices.some((p) => p.id === id)) throw new Error('找不到这项练习');
  const progress = loadCommunityProgress();
  if (!progress.participations.some((p) => p.id === id))
    progress.participations.unshift({ id, joinedOn: communityDay(), dates: [], notes: {} });
  return save(progress);
}
export function checkPracticeToday(id: string, note: string, undo = false) {
  const progress = loadCommunityProgress();
  const entry = progress.participations.find((p) => p.id === id);
  if (!entry) throw new Error('请先加入这项练习');
  const day = communityDay();
  if (undo) {
    entry.dates = entry.dates.filter((d) => d !== day);
    delete entry.notes[day];
  } else {
    if (!entry.dates.includes(day) && entry.dates.length >= 7)
      throw new Error('这项练习已完成七次');
    entry.dates = [...new Set([...entry.dates, day])].sort();
    entry.notes[day] = note.trim().slice(0, 240);
  }
  return save(progress);
}
export function leavePractice(id: string) {
  const progress = loadCommunityProgress();
  progress.participations = progress.participations.filter((p) => p.id !== id);
  return save(progress);
}
