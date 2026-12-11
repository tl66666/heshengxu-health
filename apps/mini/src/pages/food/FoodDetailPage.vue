<template>
  <view class="page food-redirect-page">
    <AppNavBar title="今日饮食" route="/pages/food/FoodDetailPage" />
    <view class="redirect-state">
      <text>正在打开你的饮食记录…</text>
      <button @tap="openRecords">打开今日饮食</button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import AppNavBar from '../../components/AppNavBar.vue';
const date = ref('');
function openRecords() {
  uni.redirectTo({ url: '/pages/food-summary/FoodSummaryPage' + (date.value ? '?date=' + encodeURIComponent(date.value) : '') });
}
onLoad((options) => {
  date.value = options?.date || '';
  openRecords();
});
</script>

<style scoped>
.food-redirect-page { min-height: 100vh; background: #fffdf9; }
.redirect-state { display: flex; flex-direction: column; align-items: center; gap: 24rpx; padding: 80rpx 28rpx; color: #65766b; font-size: 27rpx; }
.redirect-state button { padding: 18rpx 32rpx; border-radius: 18rpx; background: #eaf3eb; color: #3f7153; font-size: 26rpx; }
</style>