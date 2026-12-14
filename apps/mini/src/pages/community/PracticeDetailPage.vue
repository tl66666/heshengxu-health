<template>
  <view class="page practice-detail-page">
    <AppNavBar title="生活练习" route="/pages/community/PracticeDetailPage" />
    <template v-if="practice">
      <view class="practice-cover"
        ><view
          ><text class="cover-kicker">{{ practice.category }} · {{ practice.duration }}</text
          ><text class="cover-title">{{ practice.title }}</text
          ><text class="cover-summary">{{ practice.summary }}</text></view
        ><image :src="communityArt" mode="aspectFit"
      /></view>
      <view v-if="error" class="practice-error" role="alert">{{ error }}</view>
      <view class="practice-panel"
        ><view class="panel-heading"
          ><text>把七次小行动留下来</text><text>{{ entry?.dates.length || 0 }} / 7</text></view
        ><view class="progress-steps"
          ><view v-for="n in 7" :key="n" :class="{ done: n <= (entry?.dates.length || 0) }">{{
            n <= (entry?.dates.length || 0) ? '✓' : n
          }}</view></view
        ><text class="panel-note"
          >每天最多完成一次，不要求连续。你可以从适合自己的节奏开始。</text
        ></view
      >
      <view class="practice-panel"
        ><text class="panel-title">怎么开始</text
        ><view v-for="(step, index) in practice.steps" :key="step" class="instruction"
          ><text>{{ String(index + 1).padStart(2, '0') }}</text
          ><text>{{ step }}</text></view
        ><button class="practice-route" @tap="openFeature">打开对应记录 / 阅读 →</button
        ><text class="panel-note"
          >请完成实际行动后再确认。本页打卡不会自动写入健康记录或增加薄肌评分。</text
        ></view
      >
      <view v-if="entry" class="practice-panel"
        ><view class="panel-heading"><text>今天的一点心得</text><text>选填</text></view
        ><textarea
          v-model="note"
          maxlength="240"
          placeholder="做了什么，感觉如何？给明天留一句话。"
          :disabled="busy"
        /><text class="note-count">{{ note.length }} / 240 · 仅保存在本机当前账号</text
        ><button v-if="checkedToday" class="practice-undo" @tap="undoToday">
          撤销今日完成记录
        </button></view
      >
      <view v-if="entry?.dates.length" class="practice-panel"
        ><text class="panel-title">我的练习手记</text
        ><view v-for="date in [...entry.dates].reverse()" :key="date" class="practice-history"
          ><text>{{ date }}<text v-if="date === day"> · 今天</text></text
          ><text>{{ entry.notes[date] || '完成了一次练习，继续按自己的节奏来。' }}</text></view
        ></view
      >
      <button v-if="entry" class="practice-leave" @tap="leave">退出本项练习</button>
      <view class="practice-dock"
        ><text>{{
          !entry
            ? '加入后开始记录，进度保存在本机当前账号'
            : checkedToday
              ? '今天已经完成 · 可以修改并保存心得'
              : entry.dates.length === 7
                ? '七次小行动，都有了自己的印记'
                : '确认前，先完成今天的实际行动'
        }}</text
        ><button
          class="practice-primary"
          :disabled="busy || (!checkedToday && entry?.dates.length === 7)"
          @tap="submit"
        >
          {{
            !entry
              ? '加入我的练习'
              : checkedToday
                ? '保存今日心得'
                : entry.dates.length === 7
                  ? '已完成七次练习'
                  : '完成今日练习'
          }}
        </button></view
      >
    </template>
    <view v-else class="practice-panel"
      ><text class="panel-title">没有找到这项练习</text
      ><text class="panel-note">返回社区，选择一项现在适合自己的小行动。</text
      ><button class="practice-route" @tap="backToCommunity">返回社区</button></view
    >
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { onLoad, onShow } from '@dcloudio/uni-app';
import AppNavBar from '../../components/AppNavBar.vue';
import { communityArt } from '../../features/community/art.js';
import {
  checkPracticeToday,
  communityDay,
  joinPractice,
  leavePractice,
  loadCommunityProgress,
  practices,
  type CommunityProgress,
} from '../../features/community/practices.js';
const id = ref('');
const day = ref(communityDay());
const note = ref('');
const error = ref('');
const busy = ref(false);
const progress = ref<CommunityProgress>({ version: 1, participations: [] });
const practice = computed(() => practices.find((item) => item.id === id.value));
const entry = computed(() => progress.value.participations.find((item) => item.id === id.value));
const checkedToday = computed(() => entry.value?.dates.includes(day.value) || false);
function refresh() {
  day.value = communityDay();
  try {
    progress.value = loadCommunityProgress();
    note.value = entry.value?.notes[day.value] || '';
    error.value = '';
  } catch {
    error.value = '练习进度暂时无法读取，请返回后重试。';
  }
}
function update(operation: () => CommunityProgress, message: string) {
  if (busy.value) return;
  busy.value = true;
  try {
    progress.value = operation();
    day.value = communityDay();
    note.value = entry.value?.notes[day.value] || '';
    error.value = '';
    uni.showToast({ title: message, icon: 'none' });
  } catch {
    error.value = '这次没有保存成功，请检查本机存储后重试。';
  } finally {
    busy.value = false;
  }
}
function submit() {
  if (!practice.value) return;
  if (!entry.value) {
    update(() => joinPractice(id.value), '已加入，从一次小行动开始');
    return;
  }
  update(
    () => checkPracticeToday(id.value, note.value),
    checkedToday.value ? '今日心得已保存' : '今天的一次已记下',
  );
}
function undoToday() {
  update(() => checkPracticeToday(id.value, '', true), '已撤销今日记录');
}
function leave() {
  uni.showModal({
    title: '退出这项练习？',
    content: '将清除本项练习的本机打卡和心得；其他练习、阅读与健康记录不受影响。',
    confirmText: '退出练习',
    success: (result) => {
      if (result.confirm) update(() => leavePractice(id.value), '已退出这项练习');
    },
  });
}
function openFeature() {
  const url = practice.value?.route;
  if (!url) return;
  if (url === '/pages/plan/PlanPage') uni.switchTab({ url });
  else uni.navigateTo({ url });
}
function backToCommunity() {
  uni.switchTab({ url: '/pages/community/CommunityPage' });
}
onLoad((options) => {
  id.value = options?.id || '';
  refresh();
});
onShow(refresh);
</script>

<style scoped>
.practice-detail-page {
  padding: 0 30rpx calc(200rpx + env(safe-area-inset-bottom));
  background: #f8f7f0;
}
.practice-cover {
  display: flex;
  align-items: center;
  gap: 12rpx;
  padding: 24rpx;
  margin: 20rpx 0 24rpx;
  border-radius: 26rpx;
  border: 1rpx solid #ded8bd;
  background: linear-gradient(125deg, #f6eed8, #edf0de);
}
.practice-cover > view {
  flex: 1;
  min-width: 0;
}
.practice-cover image {
  width: 220rpx;
  height: 200rpx;
  flex: none;
}
.cover-kicker {
  display: block;
  color: #967b4f;
  font-size: 21rpx;
}
.cover-title {
  display: block;
  margin: 18rpx 0;
  color: #365139;
  font-family: serif;
  font-weight: 700;
  font-size: 36rpx;
  line-height: 1.5;
}
.cover-summary {
  display: block;
  font-size: 23rpx;
  color: #758166;
  line-height: 1.8;
}
.practice-panel {
  padding: 28rpx;
  margin-bottom: 22rpx;
  background: #fffef8;
  border: 1rpx solid #e0e5d6;
  border-radius: 24rpx;
}
.panel-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 14rpx;
  color: #3b593e;
  font-size: 28rpx;
  font-weight: 700;
}
.panel-heading text + text {
  flex: none;
  font-size: 22rpx;
  color: #927a4f;
  font-weight: 400;
}
.panel-title {
  display: block;
  color: #3b593e;
  font-size: 28rpx;
  font-weight: 700;
}
.panel-note {
  display: block;
  margin-top: 18rpx;
  color: #899079;
  font-size: 22rpx;
  line-height: 1.9;
}
.progress-steps {
  display: flex;
  gap: 10rpx;
  margin: 26rpx 0;
}
.progress-steps view {
  flex: 1;
  height: 60rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #eef0e3;
  border-radius: 14rpx;
  color: #b0b79e;
  font-size: 24rpx;
}
.progress-steps .done {
  background: #62805b;
  color: #fff;
}
.instruction {
  display: flex;
  align-items: flex-start;
  gap: 20rpx;
  margin-top: 28rpx;
}
.instruction text:first-child {
  flex: none;
  font-family: serif;
  color: #c2af81;
  font-size: 32rpx;
}
.instruction text + text {
  color: #64785d;
  font-size: 25rpx;
  line-height: 1.8;
}
.practice-route {
  width: 100%;
  margin-top: 28rpx;
  padding: 20rpx;
  border-radius: 18rpx;
  border: 1rpx solid #cddbc2;
  color: #496c46;
  background: #eef2e7;
  font-size: 25rpx;
}
textarea {
  width: 100%;
  height: 170rpx;
  padding: 20rpx;
  margin-top: 22rpx;
  font-size: 25rpx;
  line-height: 1.8;
}
.note-count {
  display: block;
  margin-top: 12rpx;
  color: #949b84;
  text-align: right;
  font-size: 20rpx;
}
.practice-undo {
  margin-top: 22rpx;
  padding: 14rpx;
  color: #8e7a58;
  font-size: 23rpx;
}
.practice-history {
  margin-top: 24rpx;
  padding-bottom: 20rpx;
  border-bottom: 1rpx solid #ebeddf;
}
.practice-history > text {
  display: block;
  color: #64805a;
  font-size: 22rpx;
}
.practice-history > text + text {
  margin-top: 12rpx;
  color: #87917a;
  font-size: 24rpx;
  line-height: 1.8;
}
.practice-leave {
  width: 100%;
  padding: 24rpx;
  color: #a18e72;
  font-size: 23rpx;
}
.practice-dock {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: 80;
  padding: 18rpx 30rpx calc(20rpx + env(safe-area-inset-bottom));
  border-top: 1rpx solid #dbe2d1;
  background: #fffef8;
}
.practice-dock > text {
  display: block;
  margin-bottom: 14rpx;
  text-align: center;
  color: #7c886c;
  font-size: 21rpx;
  line-height: 1.7;
}
.practice-primary {
  width: 100%;
  padding: 24rpx 16rpx;
  border-radius: 20rpx;
  color: #fff;
  background: #3d6846;
  font-size: 29rpx;
  font-weight: 700;
}
.practice-primary[disabled] {
  color: #76896a;
  background: #e3e9d9;
}
.practice-error {
  padding: 20rpx;
  margin-bottom: 20rpx;
  border-radius: 18rpx;
  color: #9d6738;
  background: #fff0db;
  font-size: 24rpx;
  line-height: 1.8;
}
button::after {
  border: 0;
}
button:active {
  opacity: 0.8;
}
</style>
