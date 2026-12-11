<template>
  <view class="page sleep-page">
    <AppNavBar title="睡眠记录" route="/pages/sleep/SleepDetailPage" /><view class="detail-date-chip">{{ dateLabel }}</view>
    <view class="hero"
      ><view class="art-stage"
        ><image src="/static/illustrations/program-sleep.png" mode="widthFix" /></view
      ><view class="hero-copy"
        ><text>把昨晚的安稳，留给今天</text><text>序序会帮你把作息和梦境轻轻收好</text></view
      ></view
    >
    <view class="section"
      ><view class="section-heading"
        ><text class="section-title">昨晚的作息</text
        ><text v-if="editingDate !== today" class="editing-badge"
          >正在编辑 {{ editingDate }}</text
        ></view
      ><text class="section-sub">选好入睡和起床时间，睡眠时长会自动算好</text>
      <view class="time-pair"
        ><picker mode="time" :value="bedtime" @change="setBedtime"
          ><view class="time-cell"
            ><text>入睡时间</text><strong>{{ bedtime }}</strong
            ><text>›</text></view
          ></picker
        ><view class="dash">—</view
        ><picker mode="time" :value="wakeTime" @change="setWakeTime"
          ><view class="time-cell"
            ><text>起床时间</text><strong>{{ wakeTime }}</strong
            ><text>›</text></view
          ></picker
        ></view
      >
      <view class="duration"
        ><text>预计睡眠时长</text><strong>{{ formatSleepDuration(sleepMinutes) }}</strong></view
      >
    </view>
    <view class="section"
      ><text class="section-title">睡眠质量</text
      ><view class="quality-row"
        ><button
          v-for="item in qualities"
          :key="item.value"
          :class="['quality', { selected: quality === item.value }]"
          @tap="quality = item.value"
        >
          {{ item.label }}
        </button></view
      ></view
    >
    <view class="section"
      ><view class="section-title-row"
        ><text class="section-title">记录你的梦境</text><text class="optional">选填</text></view
      ><textarea
        v-model="dream"
        class="dream"
        maxlength="160"
        placeholder="比如：梦见和序序在花园里吃早餐"
      />
    </view>
    <button class="save" @tap="save">保存睡眠记录</button>
    <view class="history"
      ><view class="history-head"
        ><text>睡眠小档案</text><text>{{ history.length }} 条记录</text></view
      ><view
        v-if="history.length"
        v-for="item in history"
        :key="item.date"
        class="history-row"
        @tap="editRecord(item)"
        ><view class="history-main"
          ><text class="history-date">{{ item.date }}</text
          ><text class="history-meta"
            >{{ item.sleep?.bedtime || '--:--' }} - {{ item.sleep?.wakeTime || '--:--' }} ·
            {{ formatSleepDuration(item.sleep?.durationMinutes || 0) }} ·
            {{ qualityLabel(item.sleep?.quality) }}</text
          ></view
        ><view class="history-side"
          ><text class="dream-preview">{{ item.sleep?.dream || '这晚没有留下梦境文字' }}</text
          ><view class="history-actions"
            ><button class="history-action edit-action" @tap.stop="editRecord(item)">编辑</button
            ><button class="history-action delete-action" @tap.stop="removeRecord(item.date)">
              删除
            </button></view
          ></view
        ></view
      ><view v-else class="empty">保存后，这里会出现你的睡眠记录。</view></view
    >
      <DetailReadingCard guide-id="muscle-recovery" heading="看看这一周的恢复与安排" />
  </view>
</template>
<script setup lang="ts">
import { computed, ref } from 'vue';
import DetailReadingCard from '../../components/DetailReadingCard.vue';
import AppNavBar from '../../components/AppNavBar.vue';
import { onShow } from '@dcloudio/uni-app';
import {
  formatSleepDuration,
  listWellnessJournals,
  loadWellnessJournal,
  saveSleep,
  clearSleep,
  sleepDuration,
  type SleepQuality,
} from '../../features/wellness/wellness-journal.js';
const now = new Date();
const today = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const dateLabel = `${now.getMonth() + 1}月${now.getDate()}日`;
const bedtime = ref(loadWellnessJournal().sleep?.bedtime || '23:00');
const wakeTime = ref(loadWellnessJournal().sleep?.wakeTime || '07:00');
const quality = ref<SleepQuality>(loadWellnessJournal().sleep?.quality || 'good');
const dream = ref(loadWellnessJournal().sleep?.dream || '');
const editingDate = ref(today);
const history = ref(listWellnessJournals().filter((item) => item.sleep));
const sleepMinutes = computed(() => sleepDuration(bedtime.value, wakeTime.value));
const qualities = [
  { value: 'poor', label: '不太好' },
  { value: 'fair', label: '一般' },
  { value: 'good', label: '挺好' },
] as const;
function setBedtime(e: { detail: { value: string } }) {
  bedtime.value = e.detail.value;
}
function setWakeTime(e: { detail: { value: string } }) {
  wakeTime.value = e.detail.value;
}
function qualityLabel(value?: SleepQuality) {
  return value === 'good' ? '挺好' : value === 'fair' ? '一般' : '不太好';
}
function save() {
  saveSleep(
    {
      bedtime: bedtime.value,
      wakeTime: wakeTime.value,
      quality: quality.value,
      dream: dream.value.trim(),
    },
    editingDate.value,
  );
  history.value = listWellnessJournals().filter((item) => item.sleep);
  uni.showToast({
    title: editingDate.value === today ? '睡眠已保存' : '睡眠记录已修改',
    icon: 'success',
  });
}
function editRecord(item: ReturnType<typeof listWellnessJournals>[number]) {
  if (!item.sleep) return;
  editingDate.value = item.date;
  bedtime.value = item.sleep.bedtime || '23:00';
  wakeTime.value = item.sleep.wakeTime || '07:00';
  quality.value = item.sleep.quality;
  dream.value = item.sleep.dream || '';
  uni.pageScrollTo({ scrollTop: 0, duration: 220 });
}
function removeRecord(date: string) {
  uni.showModal({
    title: '删除这条睡眠记录？',
    content: '删除后无法恢复',
    confirmColor: '#709a79',
    success: (result) => {
      if (!result.confirm) return;
      clearSleep(date);
      history.value = listWellnessJournals().filter((item) => item.sleep);
      if (editingDate.value === date) {
        editingDate.value = today;
        const current = loadWellnessJournal();
        bedtime.value = current.sleep?.bedtime || '23:00';
        wakeTime.value = current.sleep?.wakeTime || '07:00';
        quality.value = current.sleep?.quality || 'good';
        dream.value = current.sleep?.dream || '';
      }
      uni.showToast({ title: '已删除', icon: 'success' });
    },
  });
}
function goBack() {
  uni.navigateBack();
}
onShow(() => {
  history.value = listWellnessJournals().filter((item) => item.sleep);
});
</script>
<style scoped>
.page {
  min-height: 100vh;
  box-sizing: border-box;
  padding:calc(112rpx + env(safe-area-inset-top)) 28rpx calc(40rpx + env(safe-area-inset-bottom));
  background: #f7fbf7;
  color: #45564f;
}
.nav {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 24rpx;
}
.back,
.nav-space {
  width: 64rpx;
  height: 64rpx;
}
.back {
  padding: 0;
  color: #43554d;
  border: 0;
  background: transparent;
  font-size: 56rpx;
  line-height: 64rpx;
}
.title {
  display: block;
  text-align: center;
  font-size: 34rpx;
  font-weight: 700;
}
.date {
  display: block;
  margin-top: 4rpx;
  color: #9aa9a2;
  font-size: 19rpx;
  text-align: center;
}
.hero {
  overflow: hidden;
  border-radius: 28rpx;
  background: #f4f1e6;
  box-shadow: 0 10rpx 24rpx rgba(77, 112, 89, 0.07);
}
.art-stage {
  width: 100%;
  height: 330rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f4f1e6;
}
.art-stage image {
  width: 100%;
  height: 100%;
  opacity: 0.98;
}
.hero-copy {
  padding: 18rpx 22rpx 20rpx;
  background: #fffdf8;
}
.hero-copy text {
  display: block;
}
.hero-copy text:first-child {
  color: #4c5f54;
  font-size: 27rpx;
  font-weight: 700;
}
.hero-copy text:last-child {
  margin-top: 7rpx;
  color: #98a59f;
  font-size: 19rpx;
}
.section {
  margin-top: 20rpx;
  padding: 26rpx 24rpx;
  border: 1rpx solid #e5eee7;
  border-radius: 24rpx;
  background: #fff;
  box-shadow: 0 8rpx 24rpx rgba(77, 112, 89, 0.06);
}
.section-title {
  display: block;
  color: #4a5c53;
  font-size: 26rpx;
  font-weight: 700;
}
.section-sub {
  display: block;
  margin-top: 6rpx;
  color: #9aa8a1;
  font-size: 19rpx;
}
.time-pair {
  display: flex;
  align-items: center;
  margin-top: 20rpx;
}
.time-pair picker {
  flex: 1;
}
.dash {
  padding: 0 10rpx;
  color: #b0bdb5;
}
.time-cell {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16rpx;
  border: 1rpx solid #e4ece6;
  border-radius: 16rpx;
  background: #fbfdf9;
}
.time-cell text:first-child {
  color: #8b9a93;
  font-size: 18rpx;
}
.time-cell strong {
  margin-left: auto;
  margin-right: 10rpx;
  color: #42564b;
  font-size: 27rpx;
}
.time-cell text:last-child {
  color: #a5b1aa;
  font-size: 26rpx;
}
.duration {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 16rpx;
  padding-top: 16rpx;
  border-top: 1rpx solid #eef2ee;
  color: #899891;
  font-size: 20rpx;
}
.duration strong {
  color: #70a98d;
  font-size: 24rpx;
}
.quality-row {
  display: flex;
  gap: 10rpx;
  margin-top: 18rpx;
}
.quality {
  flex: 1;
  height: 66rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1rpx solid #e4ece6;
  border-radius: 16rpx;
  color: #7f9088;
  background: #fff;
  font-size: 20rpx;
}
.quality.selected {
  color: #5d9b7d;
  border-color: #8bc8a7;
  background: #edf8f0;
}
.section-title-row {
  display: flex;
  justify-content: space-between;
}
.optional {
  color: #aab5ae;
  font-size: 18rpx;
}
.dream {
  width: 100%;
  min-height: 150rpx;
  box-sizing: border-box;
  margin-top: 16rpx;
  padding: 16rpx;
  border: 1rpx solid #e4ece6;
  border-radius: 16rpx;
  color: #53655c;
  background: #fbfdf9;
  font-size: 20rpx;
  line-height: 1.5;
}
.save {
  width: 100%;
  height: 88rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: 24rpx;
  border-radius: 24rpx;
  color: #fff;
  background: #6bc49a;
  font-size: 25rpx;
  font-weight: 600;
}
.history {
  margin-top: 28rpx;
}
.history-head {
  display: flex;
  justify-content: space-between;
  color: #52655b;
  font-size: 24rpx;
  font-weight: 700;
}
.history-head text:last-child {
  color: #a4b1aa;
  font-size: 19rpx;
  font-weight: 400;
}
.history-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16rpx;
  margin-top: 12rpx;
  padding: 18rpx 12rpx;
  border: 1rpx solid #e6eee8;
  border-radius: 18rpx;
  background: #fff;
}
.history-row text {
  display: block;
}
.history-main {
  flex: 1;
}
.history-date {
  color: #617269;
  font-size: 20rpx;
}
.history-meta {
  margin-top: 6rpx;
  color: #98a69e;
  font-size: 18rpx;
  line-height: 1.4;
}
.dream-preview {
  max-width: 45%;
  color: #71857b;
  font-size: 18rpx;
  line-height: 1.45;
  word-break: break-all;
}
.empty {
  margin-top: 14rpx;
  padding: 22rpx 0;
  color: #a2afa8;
  font-size: 19rpx;
  text-align: center;
}
</style>

<style scoped>
/* Full-bleed illustration: match the source ratio so the artwork reads as one scene. */
.sleep-page .hero {
  margin-right: 0 !important;
  margin-left: 0 !important;
  border-color: #dfe8e1 !important;
  border-radius: 20rpx !important;
  background: #f5f8f3 !important;
}
.sleep-page .art-stage {
  height: calc(100vw - 114rpx) !important;
  min-height: 0 !important;
  background: #f5f8f3 !important;
}
.sleep-page .art-stage image {
  display: block !important;
  width: 100% !important;
  height: 100% !important;
  object-fit: contain !important;
  object-position: center center !important;
  opacity: 1 !important;
  mix-blend-mode: normal !important;
  filter: saturate(1.05) contrast(1.03) brightness(1.01) !important;
}
.sleep-page .hero-copy {
  padding: 22rpx 24rpx 24rpx !important;
  border-top: 1rpx solid #e7eee8 !important;
  background: #fffefa !important;
}
.sleep-page .hero-copy text:first-child { color: #234836 !important; font-size: 28rpx !important; }
.sleep-page .hero-copy text:last-child { color: #708077 !important; font-size: 19rpx !important; }
</style>
<style scoped>
.page {
  padding: calc(96rpx + env(safe-area-inset-top)) 24rpx calc(44rpx + env(safe-area-inset-bottom));
  background: #f4f7f1;
  color: #3f5147;
}
.nav {
  margin-bottom: 18rpx;
}
.back {
  width: 58rpx;
  height: 58rpx;
  color: #52695a;
  font-size: 48rpx;
  line-height: 58rpx;
}
.nav-space {
  width: 58rpx;
  height: 58rpx;
}
.title {
  color: #3b5143;
  font-size: 32rpx;
  letter-spacing: 0;
}
.date {
  color: #9aaa9e;
  font-size: 18rpx;
}
.hero {
  border: 1rpx solid #e0e9df;
  border-radius: 22rpx;
  background: #e9f0e5;
  box-shadow: 0 8rpx 22rpx rgba(67, 92, 70, 0.06);
}
.art-stage {
  height: 580rpx;
  background: #e9f0e5;
}
.art-stage image {
  width: 100%;
  height: 100%;
  mix-blend-mode: multiply;
}
.hero-copy {
  padding: 20rpx 22rpx 22rpx;
  background: #fffdf8;
}
.hero-copy text:first-child {
  color: #405848;
  font-size: 28rpx;
}
.hero-copy text:last-child {
  margin-top: 8rpx;
  color: #899a8d;
  font-size: 19rpx;
}
.section {
  margin-top: 16rpx;
  padding: 24rpx 22rpx;
  border: 1rpx solid #e2e9e0;
  border-radius: 18rpx;
  background: rgba(255, 255, 255, 0.92);
  box-shadow: none;
}
.section-title {
  color: #405548;
  font-size: 25rpx;
}
.section-sub {
  color: #91a095;
  font-size: 18rpx;
}
.time-pair {
  margin-top: 18rpx;
}
.time-cell {
  min-height: 82rpx;
  padding: 14rpx 15rpx;
  border: 1rpx solid #dce7dc;
  border-radius: 14rpx;
  background: #f9fcf7;
}
.time-cell text:first-child {
  color: #8a9a8e;
  font-size: 17rpx;
}
.time-cell strong {
  color: #3e5947;
  font-size: 28rpx;
}
.time-cell text:last-child {
  color: #93a399;
  font-size: 24rpx;
}
.dash {
  color: #a8b6aa;
}
.duration {
  border-top-color: #edf2eb;
  color: #87988b;
  font-size: 19rpx;
}
.duration strong {
  color: #5e9570;
  font-size: 24rpx;
}
.quality-row {
  gap: 9rpx;
  margin-top: 16rpx;
}
.quality {
  height: 62rpx;
  border-color: #dce7dc;
  border-radius: 14rpx;
  color: #778a7d;
  background: #fbfdf9;
  font-size: 19rpx;
}
.quality.selected {
  border-color: #9dbda3;
  color: #4e7a5b;
  background: #edf5ea;
}
.dream {
  min-height: 138rpx;
  border-color: #dce7dc;
  border-radius: 14rpx;
  background: #f9fcf7;
  font-size: 19rpx;
}
.save {
  height: 78rpx;
  margin-top: 18rpx;
  border-radius: 17rpx;
  background: #709a79;
  box-shadow: 0 8rpx 18rpx rgba(92, 137, 101, 0.18);
  font-size: 24rpx;
}
.history {
  margin-top: 28rpx;
}
.history-head {
  padding: 0 2rpx 12rpx;
  border-bottom: 1rpx solid #dfe8df;
  color: #486050;
  font-size: 23rpx;
}
.history-head text:last-child {
  color: #95a399;
  font-size: 18rpx;
}
.history-row {
  margin-top: 0;
  padding: 18rpx 2rpx;
  border: 0;
  border-bottom: 1rpx solid #e2e9e1;
  border-radius: 0;
  background: transparent;
}
.history-date {
  color: #587060;
  font-size: 19rpx;
}
.history-meta {
  color: #8d9e92;
  font-size: 17rpx;
}
.dream-preview {
  max-width: 42%;
  color: #73857a;
  font-size: 17rpx;
}
.empty {
  color: #95a49a;
  font-size: 18rpx;
}
</style>
<style scoped>
.art-stage {
  height: 640rpx;
  display: block;
  line-height: 0;
}
.art-stage image {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
  object-position: center;
}
.section-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12rpx;
}
.editing-badge {
  color: #6f9a79;
  font-size: 17rpx;
  white-space: nowrap;
}
.history-side {
  display: flex;
  flex: 0 0 46%;
  flex-direction: column;
  align-items: flex-end;
  gap: 10rpx;
}
.history-actions {
  display: flex;
  gap: 8rpx;
}
.history-action {
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 62rpx;
  height: 42rpx;
  padding: 0 10rpx;
  border: 1rpx solid #dce7dc;
  border-radius: 10rpx;
  color: #6f8878;
  background: #f8fbf6;
  font-size: 17rpx;
  line-height: 1;
}
.delete-action {
  border-color: #ead9d3;
  color: #b47d72;
  background: #fffaf8;
}
</style>

<style scoped>
/* Sleep uses the illustration as a full-width scene; the form remains softly framed below it. */
.sleep-page {
  padding-right: 24rpx !important;
  padding-left: 24rpx !important;
  background: #fffdf9 !important;
}
.sleep-page .hero {
  width: calc(100% + 48rpx) !important;
  margin-right: -24rpx !important;
  margin-left: -24rpx !important;
  border: 0 !important;
  border-radius: 0 0 28rpx 28rpx !important;
  background: #f8f5ec !important;
  box-shadow: 0 8rpx 22rpx rgba(101, 91, 73, 0.06) !important;
}
.sleep-page .art-stage {
  width: 100% !important;
  height: 100vw !important;
  min-height: 0 !important;
  background: #f8f5ec !important;
}
.sleep-page .art-stage image {
  width: 100% !important;
  height: 100% !important;
  object-fit: contain !important;
  object-position: center !important;
}
.sleep-page .hero-copy {
  padding: 22rpx 32rpx 26rpx !important;
  background: #fffdf9 !important;
}
.sleep-page .section {
  margin-top: 18rpx !important;
  border-radius: 22rpx !important;
  background: #ffffff !important;
  box-shadow: 0 7rpx 18rpx rgba(93, 83, 72, 0.035) !important;
}
.sleep-page .time-cell,
.sleep-page .quality,
.sleep-page .dream {
  border-radius: 18rpx !important;
  background: #fbfcf8 !important;
}
.sleep-page .history-row {
  border-radius: 18rpx !important;
  background: #ffffff !important;
}
</style>

<style scoped>
/* 修复层级：widthFix 图片整幅展示，文案渐变叠入 */
.sleep-page .art-stage {
  height: auto;
  overflow: visible;
  background: transparent;
}
.sleep-page .art-stage image {
  width: 100%;
  height: auto;
  display: block;
}
.sleep-page .hero-copy {
  position: relative;
  z-index: 1;
  margin-top: -96rpx;
  padding: 120rpx 28rpx 24rpx;
  background: linear-gradient(180deg, rgba(244, 248, 251, 0) 0%, rgba(244, 248, 251, 0.94) 64rpx, #f4f8fb 100%);
}
.sleep-page .hero-copy text:first-child {
  color: var(--hz-ink);
  font-size: 30rpx;
  font-weight: 750;
}
.sleep-page .hero-copy text:last-child {
  margin-top: 8rpx;
  color: var(--hz-muted);
  font-size: 20rpx;
}
</style>
