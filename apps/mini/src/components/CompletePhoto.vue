<template>
  <view class="complete-photo" :style="{ width: `${frameWidth}rpx` }">
    <image :key="src" class="complete-photo-image" :src="src" mode="widthFix" @load="measure" />
  </view>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { completePhotoWidth } from './complete-photo.js';
const props = withDefaults(defineProps<{ src: string; maxWidth?: number; maxHeight?: number }>(), { maxWidth: 700, maxHeight: 640 });
const size = ref({ width: 0, height: 0 });
watch(() => props.src, () => { size.value = { width: 0, height: 0 }; });
const frameWidth = computed(() => completePhotoWidth(size.value.width, size.value.height, props.maxWidth, props.maxHeight));
function measure(event: unknown) {
  const detail = (event as { detail?: { width: number; height: number } })?.detail;
  if (detail && detail.width > 0 && detail.height > 0) size.value = detail;
}
</script>

<style scoped>
.complete-photo {
  max-width: 100%;
  height: auto;
  margin: 0 auto;
  overflow: hidden;
  border-radius: 22rpx;
  line-height: 0;
  background: #f8f6ef;
}
.complete-photo-image {
  display: block;
  width: 100%;
  height: auto;
  object-fit: contain;
}
</style>
