<template>
  <view class="page community-page">
    <AppNavBar title="同伴社区" route="/pages/community/CommunityPage" :back-disabled="true" />
    <view class="community-heading">
      <view
        ><text class="eyebrow">THE EVERYDAY CLUB</text></view
      >
      <button class="library-link" @tap="openLibrary">成长书柜 ↗</button>
    </view>
    <view class="club-hero">
      <view class="hero-copy"
        ><text class="hero-label">精选内容 · 个人实践</text
        ><text class="hero-title">读一点，做一点。让日常慢慢生长。</text
        ><text class="hero-note">从有出处的阅读，到你亲自完成的一件小事。</text></view
      >
      <image class="club-art" :src="communityArt" mode="aspectFit" />
    </view>
    <view class="club-stats">
      <view
        ><text class="stat-value">{{ library.completedGuideIds.length }}</text
        ><text>篇已读</text></view
      >
      <view
        ><text class="stat-value">{{ ongoing.length }}</text
        ><text>项练习中</text></view
      >
      <view
        ><text class="stat-value">{{ completed.length }}</text
        ><text>项已完成</text></view
      >
    </view>
    <view class="club-tabs"
      ><button :class="{ selected: tab === 'discover' }" @tap="tab = 'discover'">生活练习</button
      ><button :class="{ selected: tab === 'reading' }" @tap="tab = 'reading'">精选阅读</button
      ><button :class="{ selected: tab === 'mine' }" @tap="tab = 'mine'">
        我的练习
        <text v-if="progress.participations.length">{{ progress.participations.length }}</text>
      </button></view
    >
    <view v-if="error" class="club-error" role="alert"
      ><text>{{ error }}</text
      ><button @tap="refresh">重新读取</button></view
    >

    <template v-if="tab === 'discover'">
      <view class="section-heading"
        ><text>今天，从一件小事开始</text><text class="small-note">按自己的节奏</text></view
      >
      <button class="daily-practice" @tap="openPractice(daily.id)">
        <view class="daily-date"><text>每日</text><text>一练</text></view
        ><view class="daily-copy"
          ><text class="daily-title">{{ daily.title }}</text
          ><text>{{ daily.summary }}</text
          ><text class="daily-meta">{{ daily.duration }} · 查看步骤与参与 →</text></view
        >
      </button>
      <view class="section-heading"
        ><text>生活练习室</text><text class="small-note">每天一次，完成七次</text></view
      >
      <text class="section-description"
        >不要求连续。完成情况由你确认，进度保存在本机当前账号。</text
      >
      <view class="practice-grid"
        ><button
          v-for="item in practices"
          :key="item.id"
          class="practice-card"
          @tap="openPractice(item.id)"
        >
          <view class="practice-top"
            ><image :src="practiceIcon(item.icon)" mode="aspectFit" /><text>{{
              item.category
            }}</text></view
          ><text class="practice-title">{{ item.title }}</text
          ><text class="practice-summary">{{ item.summary }}</text
          ><text class="practice-link"
            >{{
              participation(item.id)
                ? `${participation(item.id)?.dates.length || 0} / 7 次 · 继续`
                : `${item.duration} · 了解练习`
            }}
            →</text
          >
        </button></view
      >
    </template>
    <template v-if="tab === 'reading'">
      <view class="section-heading reading-heading"
        ><text>一起把生活读懂一点</text
        ><button @tap="savedOnly = !savedOnly" :class="{ 'saved-active': savedOnly }">
          {{ savedOnly ? '查看全部' : '只看收藏' }}
        </button></view
      >
      <view class="club-search"
        ><image src="/static/icons/svg/search.svg" mode="aspectFit" /><input
          v-model="query"
          placeholder="搜索训练、饮水、时间与学习…"
          confirm-type="search"
        /><button v-if="query" @tap="query = ''" aria-label="清除搜索">×</button></view
      >
      <scroll-view scroll-x class="topic-scroll" :show-scrollbar="false"
        ><view class="topic-list"
          ><button :class="{ selected: topic === 'all' }" @tap="topic = 'all'">全部</button
          ><button
            v-for="item in topics"
            :key="item.id"
            :class="{ selected: topic === item.id }"
            @tap="topic = item.id"
          >
            {{ item.title }}
          </button></view
        ></scroll-view
      >
      <text class="result-count">{{ reading.length }} 篇指南 · 原创整理，附参考出处</text>
      <view v-if="!reading.length" class="club-empty"
        ><text>还没有符合条件的内容</text><text>试试其他关键词，或在阅读页收藏感兴趣的指南。</text
        ><button @tap="resetReading">查看全部指南</button></view
      >
      <button
        v-for="(guide, index) in reading"
        :key="guide.id"
        class="reading-card"
        @tap="openGuide(guide.id)"
      >
        <view class="reading-number">{{ String(index + 1).padStart(2, '0') }}</view
        ><view class="reading-copy"
          ><view class="reading-meta"
            ><text>{{ topicName(guide.topic) }} · {{ readingMinutes(guide) }} 分钟</text
            ><text v-if="library.completedGuideIds.includes(guide.id)">已读</text></view
          ><text class="reading-title">{{ guide.title }}</text
          ><text class="reading-subtitle">{{ guide.subtitle }}</text
          ><text class="reading-action">{{ guide.action }} →</text></view
        >
      </button>
    </template>
    <template v-else-if="tab === 'mine'">
      <view class="mine-note"
        ><text>我的七次练习</text
        ><text
          >每天最多记录一次，可以撤销当天记录。个人心得仅保存在本机，不会发布给其他人。</text
        ></view
      >
      <view v-if="!progress.participations.length" class="club-empty"
        ><image :src="communityArt" mode="aspectFit" /><text>给一件小事留个位置</text
        ><text>选择你现在需要的练习，从今天的一次开始。</text
        ><button @tap="tab = 'discover'">挑选我的练习</button></view
      >
      <button
        v-for="entry in progress.participations"
        :key="entry.id"
        class="joined-card"
        @tap="openPractice(entry.id)"
      >
        <view class="joined-head"
          ><text>{{ practiceName(entry.id) }}</text
          ><text>{{
            entry.dates.length === 7
              ? '已完成'
              : entry.dates.includes(day)
                ? '今日已完成'
                : '等待今天的一次'
          }}</text></view
        ><view class="seven-steps"
          ><view v-for="n in 7" :key="n" :class="{ filled: n <= entry.dates.length }">{{
            n <= entry.dates.length ? '✓' : n
          }}</view></view
        ><view class="joined-foot"
          ><text>{{ entry.dates.length }} / 7 次 · {{ entry.joinedOn }} 加入</text
          ><text>查看与记录 →</text></view
        >
      </button>
    </template>
    <text class="community-footer">精选阅读与个人练习空间 · 你的进度，只和自己比较</text>
    <MiniTabBar active="community" />
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { onShow } from '@dcloudio/uni-app';
import MiniTabBar from '../../components/MiniTabBar.vue';
import AppNavBar from '../../components/AppNavBar.vue';
import { communityArt } from '../../features/community/art.js';
import {
  communityDay,
  loadCommunityProgress,
  practices,
  type CommunityProgress,
} from '../../features/community/practices.js';
import { findGuides, topics } from '../../features/version-answer/content.js';
import { loadLibrary } from '../../features/version-answer/store.js';
import { readingMinutes } from '../../features/version-answer/learning.js';

const tab = ref<'discover' | 'reading' | 'mine'>('discover');
const topic = ref('all');
const query = ref('');
const savedOnly = ref(false);
const error = ref('');
const day = ref(communityDay());
const library = ref(loadLibrary());
const progress = ref<CommunityProgress>({ version: 1, participations: [] });
const ongoing = computed(() => progress.value.participations.filter((p) => p.dates.length < 7));
const completed = computed(() => progress.value.participations.filter((p) => p.dates.length === 7));
const daily = computed(
  () => practices[Math.floor(Date.parse(day.value + 'T00:00:00Z') / 86400000) % practices.length]!,
);
const reading = computed(() =>
  findGuides({
    topic: topic.value,
    query: query.value,
    saved: savedOnly.value ? library.value.bookmarks : undefined,
  }),
);
function refresh() {
  day.value = communityDay();
  library.value = loadLibrary();
  try {
    progress.value = loadCommunityProgress();
    error.value = '';
  } catch {
    error.value = '练习进度暂时无法读取，请重试；阅读仍可使用。';
  }
}
function openPractice(id: string) {
  uni.navigateTo({ url: `/pages/community/PracticeDetailPage?id=${encodeURIComponent(id)}` });
}
function openGuide(id: string) {
  uni.navigateTo({ url: `/pages/version-answer/GuidePage?id=${encodeURIComponent(id)}` });
}
function openLibrary() {
  uni.navigateTo({ url: '/pages/version-answer/VersionAnswerPage' });
}
function topicName(id: string) {
  return topics.find((t) => t.id === id)?.title || '生活指南';
}
function practiceName(id: string) {
  return practices.find((p) => p.id === id)?.title || '生活练习';
}
function participation(id: string) {
  return progress.value.participations.find((p) => p.id === id);
}
function practiceIcon(icon: string) {
  return `/static/icons/svg/${icon === 'water' || icon === 'mood' ? 'journal' : icon}.svg`;
}
function resetReading() {
  query.value = '';
  savedOnly.value = false;
  topic.value = 'all';
}
onShow(refresh);
</script>

<style scoped>
.community-page {
  padding: 0 30rpx calc(var(--hz-tabbar-height) + env(safe-area-inset-bottom) + 48rpx);
  background: #f8f7f0;
}
.community-heading,
.section-heading,
.practice-top,
.reading-meta,
.joined-head,
.joined-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14rpx;
}
.community-heading {
  margin: 12rpx 0 26rpx;
}
.eyebrow {
  display: block;
  color: #8b8069;
  font-size: 18rpx;
  letter-spacing: 2rpx;
}
.page-title {
  display: block;
  margin-top: 8rpx;
  font-size: 42rpx;
  font-weight: 750;
  color: #294c39;
}
.library-link {
  padding: 14rpx 18rpx;
  border: 1rpx solid #d9e2d2;
  border-radius: 28rpx;
  font-size: 22rpx;
  color: #40634b;
  background: #fffdf7;
}
.club-hero {
  display: flex;
  align-items: center;
  gap: 10rpx;
  padding: 28rpx 24rpx;
  border: 1rpx solid #ddd9c4;
  border-radius: 28rpx;
  background: linear-gradient(125deg, #f4edd6, #edf0df);
}
.hero-copy {
  flex: 1;
  min-width: 0;
}
.hero-label {
  display: block;
  font-size: 20rpx;
  color: #8a7047;
}
.hero-title {
  display: block;
  margin: 14rpx 0;
  font-family: serif;
  font-size: 36rpx;
  line-height: 1.5;
  font-weight: 700;
  color: #354e39;
}
.hero-note {
  display: block;
  font-size: 22rpx;
  line-height: 1.7;
  color: #66765d;
}
.club-art {
  width: 250rpx;
  height: 220rpx;
  flex: none;
}
.club-stats {
  display: flex;
  padding: 28rpx 0;
  margin-bottom: 6rpx;
  border-bottom: 1rpx solid #e3e4d8;
}
.club-stats > view {
  flex: 1;
  text-align: center;
  font-size: 22rpx;
  color: #78806e;
}
.stat-value {
  margin-right: 8rpx;
  font-size: 36rpx;
  font-weight: 700;
  color: #4c684c;
}
.club-tabs {
  display: flex;
  padding: 8rpx;
  gap: 8rpx;
  margin: 28rpx 0;
  border-radius: 22rpx;
  background: #e9ecdf;
}
.club-tabs button {
  flex: 1;
  padding: 20rpx 8rpx;
  color: #69765e;
  font-size: 26rpx;
  border-radius: 16rpx;
}
.club-tabs .selected {
  background: #fffef8;
  color: #2c6546;
  font-weight: 750;
  box-shadow: 0 4rpx 10rpx #2e50300a;
}
.section-heading {
  margin: 30rpx 0 16rpx;
  font-size: 29rpx;
  font-weight: 700;
  color: #314d39;
}
.small-note {
  font-size: 20rpx;
  font-weight: 400;
  color: #808875;
}
.section-description {
  display: block;
  margin: -4rpx 0 20rpx;
  font-size: 22rpx;
  line-height: 1.7;
  color: #7c816f;
}
.daily-practice {
  display: flex;
  align-items: center;
  gap: 22rpx;
  width: 100%;
  padding: 26rpx;
  border-radius: 24rpx;
  border: 1rpx solid #dfcda9;
  background: #fbf2df;
  text-align: left;
}
.daily-date {
  flex: none;
  padding: 12rpx;
  border-radius: 14rpx;
  background: #e6d3ab;
  color: #715935;
  font-size: 22rpx;
  line-height: 1.6;
}
.daily-date text {
  display: block;
}
.daily-copy {
  flex: 1;
  font-size: 22rpx;
  line-height: 1.7;
  color: #8b7659;
}
.daily-copy text {
  display: block;
}
.daily-title {
  font-size: 29rpx;
  color: #5b503a;
  font-weight: 700;
}
.daily-meta {
  margin-top: 10rpx;
  color: #91703e;
}
.practice-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18rpx;
}
.practice-card {
  min-width: 0;
  padding: 24rpx 22rpx;
  border-radius: 24rpx;
  border: 1rpx solid #dfe5d8;
  background: #fffef9;
  text-align: left;
}
.practice-top image {
  width: 42rpx;
  height: 42rpx;
}
.practice-top text {
  color: #89917b;
  font-size: 20rpx;
}
.practice-title {
  display: block;
  margin: 18rpx 0 10rpx;
  color: #36543d;
  font-size: 27rpx;
  line-height: 1.5;
  font-weight: 700;
}
.practice-summary {
  display: block;
  min-height: 94rpx;
  font-size: 22rpx;
  line-height: 1.7;
  color: #77806d;
}
.practice-link {
  display: block;
  margin-top: 18rpx;
  font-size: 21rpx;
  color: #8d724b;
}
.reading-heading {
  margin-top: 42rpx;
}
.reading-heading button {
  flex: none;
  color: #687c5c;
  font-weight: 400;
  font-size: 22rpx;
}
.reading-heading .saved-active {
  color: #a27743;
}
.club-search {
  display: flex;
  gap: 14rpx;
  align-items: center;
  padding: 20rpx;
  border: 1rpx solid #dbe2d4;
  border-radius: 20rpx;
  background: #fffefa;
}
.club-search image {
  width: 30rpx;
  height: 30rpx;
  opacity: 0.6;
}
.club-search input {
  flex: 1;
  min-width: 0;
  height: 42rpx;
  border: 0 !important;
  background: transparent !important;
  font-size: 24rpx;
}
.club-search button {
  width: 40rpx;
  color: #6a7a65;
}
.topic-scroll {
  width: 100%;
  margin-top: 18rpx;
  white-space: nowrap;
}
.topic-list {
  display: flex;
  gap: 12rpx;
}
.topic-list button {
  flex: none;
  padding: 14rpx 20rpx;
  border-radius: 24rpx;
  color: #77826c;
  background: #edf0e6;
  font-size: 22rpx;
}
.topic-list .selected {
  color: #fff;
  background: #466c4b;
}
.result-count {
  display: block;
  margin: 20rpx 2rpx 8rpx;
  font-size: 20rpx;
  color: #92947f;
}
.reading-card {
  display: flex;
  gap: 20rpx;
  width: 100%;
  padding: 26rpx 6rpx;
  border-bottom: 1rpx solid #e1e4d7;
  text-align: left;
}
.reading-number {
  flex: none;
  padding-top: 24rpx;
  font-family: serif;
  font-size: 38rpx;
  color: #c6b68c;
}
.reading-copy {
  flex: 1;
  min-width: 0;
}
.reading-meta {
  color: #879276;
  font-size: 20rpx;
}
.reading-title {
  display: block;
  margin: 10rpx 0;
  color: #334d39;
  font-size: 28rpx;
  font-weight: 650;
  line-height: 1.6;
}
.reading-subtitle {
  display: block;
  color: #7a8271;
  font-size: 23rpx;
  line-height: 1.7;
}
.reading-action {
  display: block;
  margin-top: 14rpx;
  color: #967a4b;
  font-size: 21rpx;
  line-height: 1.6;
}
.club-empty {
  display: flex;
  align-items: center;
  flex-direction: column;
  gap: 18rpx;
  padding: 42rpx 24rpx;
  border: 1rpx dashed #ccd7c2;
  border-radius: 24rpx;
  color: #526b4e;
  text-align: center;
  font-size: 27rpx;
}
.club-empty image {
  width: 260rpx;
  height: 190rpx;
}
.club-empty text + text {
  color: #869078;
  font-size: 23rpx;
  line-height: 1.8;
}
.club-empty button {
  padding: 18rpx 28rpx;
  border-radius: 18rpx;
  background: #3d6847;
  color: #fff;
  font-size: 25rpx;
}
.mine-note {
  padding: 4rpx 4rpx 24rpx;
}
.mine-note text {
  display: block;
  font-size: 30rpx;
  color: #3a563d;
}
.mine-note text + text {
  margin-top: 12rpx;
  font-size: 23rpx;
  line-height: 1.8;
  color: #808773;
}
.joined-card {
  width: 100%;
  margin-bottom: 20rpx;
  padding: 28rpx;
  border: 1rpx solid #dae1d0;
  border-radius: 24rpx;
  background: #fffef7;
  text-align: left;
}
.joined-head text:first-child {
  font-size: 28rpx;
  font-weight: 700;
  color: #38553c;
}
.joined-head text + text {
  font-size: 20rpx;
  color: #8e784c;
}
.seven-steps {
  display: flex;
  gap: 10rpx;
  margin: 24rpx 0;
}
.seven-steps view {
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 1;
  height: 56rpx;
  border-radius: 14rpx;
  background: #edf0e4;
  color: #b0b59f;
  font-size: 22rpx;
}
.seven-steps .filled {
  background: #63825c;
  color: white;
}
.joined-foot {
  color: #89947c;
  font-size: 21rpx;
}
.community-footer {
  display: block;
  margin-top: 36rpx;
  text-align: center;
  font-size: 20rpx;
  color: #a0a38c;
  line-height: 1.8;
}
.club-error {
  display: flex;
  align-items: center;
  gap: 16rpx;
  padding: 20rpx;
  background: #fff0de;
  color: #94663e;
  border-radius: 18rpx;
  font-size: 23rpx;
}
.club-error text {
  flex: 1;
}
.club-error button {
  font-size: 23rpx;
}
button::after {
  border: 0;
}
button:active {
  opacity: 0.8;
}
@media (max-width: 360px) {
  .club-art {
    width: 190rpx;
    height: 180rpx;
  }
  .hero-title {
    font-size: 32rpx;
  }
  .small-note {
    font-size: 18rpx;
  }
}
</style>
