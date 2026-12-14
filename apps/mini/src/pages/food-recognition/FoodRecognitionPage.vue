<template>
  <view class="page">
    <AppNavBar title="序序相机" route="/pages/food-recognition/FoodRecognitionPage" />

    <view class="camera-intro" :class="{ 'has-photo': imagePath }">
      <image
        class="camera-intro-art"
        src="/static/illustrations/home-companion-banner.png"
        mode="widthFix"
      />
      <view class="camera-intro-copy">
        <text class="camera-kicker">序序相机</text>
        <text class="camera-title">拍下食物，先看热量再记录</text>
        <text class="camera-caption">结果需要你亲自确认，不会自动写入</text>
      </view>
    </view>

    <!-- 图片选择区域 -->
    <view v-if="!imagePath" class="image-picker card" @tap="chooseImage">
      <view class="picker-icon-wrap">
        <image class="picker-icon" src="/static/icons/svg/camera.svg" mode="aspectFit" />
      </view>
      <text class="picker-title">点击拍摄或选择照片</text>
      <text class="picker-hint">支持 JPG, PNG, WebP 格式</text>
    </view>

    <!-- 图片预览 -->
    <view v-else class="image-preview card">
      <CompletePhoto :src="imagePath" :max-width="606" :max-height="520" />
      <button class="replace-btn" :disabled="processing" @tap="chooseImage">
        <image class="replace-icon" src="/static/icons/svg/camera.svg" mode="aspectFit" />
        <text class="replace-text">重新选择</text>
      </button>
      <view v-if="imageSize" class="image-info">
        <text class="info-text">{{ formatFileSize(imageSize) }}</text>
      </view>
    </view>

    <!-- 同意条款 -->
    <view class="consent-section card">
      <checkbox-group @change="updateConsent">
        <label class="consent-label">
          <checkbox
            value="agree"
            :checked="hasConsent"
            :disabled="processing"
            color="#2e7d4f"
            class="consent-checkbox"
          />
          <text class="consent-text"
            >我已阅读并同意<text class="agreement-link" @tap.stop="showRecognitionAgreement"
              >《食物识别使用协议》</text
            ></text
          >
        </label>
      </checkbox-group>
      <text class="consent-note">识别结果需要你确认后才会保存到记录</text>
    </view>

    <!-- 使用提示 -->
    <view class="tips-section card">
      <text class="tips-title">拍摄技巧</text>
      <view class="tips-list">
        <view class="tip-item">
          <image class="tip-icon" src="/static/icons/svg/check.svg" mode="aspectFit" />
          <text class="tip-text">光线充足，避免阴影</text>
        </view>
        <view class="tip-item">
          <image class="tip-icon" src="/static/icons/svg/check.svg" mode="aspectFit" />
          <text class="tip-text">食物居中，距离适中</text>
        </view>
        <view class="tip-item">
          <image class="tip-icon" src="/static/icons/svg/check.svg" mode="aspectFit" />
          <text class="tip-text">避免手指遮挡</text>
        </view>
      </view>
    </view>

    <!-- 错误提示 -->
    <view v-if="error" class="error-banner">
      <image class="error-icon" src="/static/icons/svg/close.svg" mode="aspectFit" />
      <text class="error-text">{{ error }}</text>
    </view>

    <button v-if="error" class="manual-search" @tap="manualSearch">
      <image src="/static/icons/svg/search.svg" mode="aspectFit" />
      <text>改用食物库手动记录</text>
    </button>

    <view class="camera-action-bar">
      <text class="action-hint" :class="{ 'action-error': error }" role="status">{{
        actionHint
      }}</text>
      <button v-if="!imagePath" class="camera-submit" :disabled="processing" @tap="chooseImage">
        拍摄 / 从相册选择
      </button>
      <button
        v-else
        class="camera-submit"
        :disabled="!canRecognize || processing"
        :loading="processing"
        @tap="recognize"
      >
        {{ processing ? '正在识别，请稍候' : '开始识别' }}
      </button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import AppNavBar from '../../components/AppNavBar.vue';
import CompletePhoto from '../../components/CompletePhoto.vue';
import { compressRecognitionImage } from '../../features/food/recognition-image.js';
import {
  analyzeFoodImage,
  canStartRecognition,
  grantFoodRecognitionConsent,
  imageContentType,
} from '../../features/food/food-recognition.js';
import { readImageBase64 } from '../../features/food/image-base64.js';
import {
  ensureAppSession,
  ensureWechatSession,
  isAppRuntime,
  isSignedIn,
} from '../../features/auth/auth-store.js';
import type { MealType } from '../../features/food/food.types.js';

const imagePath = ref('');
const imageSize = ref(0);
const processing = ref(false);
const error = ref('');
const hasConsent = ref(false);
const mealType = ref<MealType>('lunch');
let imagePreparation: Promise<string> | undefined;

const canRecognize = computed(() => canStartRecognition(imagePath.value, hasConsent.value));
const actionHint = computed(() =>
  processing.value
    ? '正在分析照片，请保持页面打开'
    : error.value
      ? error.value
      : !imagePath.value
        ? '先选一张食物照片，再确认识别'
        : !hasConsent.value
          ? '请先阅读并勾选食物识别使用协议'
          : '照片已就绪 · 识别后可修改食物和份量',
);

function showRecognitionAgreement() {
  uni.showModal({
    title: '食物识别使用协议',
    content:
      '点击开始识别后，所选照片将上传至服务端，并调用第三方模型分析食物、份量和营养估算。请勿上传人脸、证件或其他敏感信息。识别结果可能不准确，不作为医疗或特殊饮食依据；请核对并修改，只有你确认后才会写入饮食记录。不同意时，可使用食物库手动记录。',
    showCancel: false,
    confirmText: '我知道了',
  });
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + 'B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + 'KB';
  return (bytes / (1024 * 1024)).toFixed(1) + 'MB';
}

function chooseImage() {
  if (processing.value) return;
  uni.chooseImage({
    count: 1,
    sizeType: ['compressed'],
    sourceType: ['camera', 'album'],
    success: ({ tempFilePaths, tempFiles }) => {
      const sourcePath = tempFilePaths[0] || '';
      if (!sourcePath) {
        error.value = '没有读取到照片，请重新选择';
        return;
      }
      imagePath.value = sourcePath;
      const firstFile = Array.isArray(tempFiles) ? tempFiles[0] : tempFiles;
      imageSize.value = Number((firstFile as { size?: number } | undefined)?.size || 0);
      error.value = '';
      // Camera images can be several megabytes. Compress before Base64 upload
      // so App and WeChat stay below the API request limit.
      imagePreparation = compressRecognitionImage(sourcePath);
      imagePreparation.then((compressedPath) => {
        if (imagePath.value === sourcePath && compressedPath) imagePath.value = compressedPath;
      });
    },
    fail: (reason) => {
      const message = reason.errMsg || '';
      if (/cancel/iu.test(message)) return;
      error.value = /permission|auth|denied|权限/iu.test(message)
        ? '无法访问相机或相册，请在系统设置中允许访问后重试'
        : '照片选择失败，请重试或从相册选择照片';
      uni.showToast({ title: error.value, icon: 'none', duration: 3000 });
    },
  });
}

function updateConsent(event: { detail: { value: string[] } }) {
  hasConsent.value = event.detail.value.includes('agree');
}

function manualSearch() {
  uni.navigateTo({ url: `/pages/food-search/FoodSearchPage?mealType=${mealType.value}` });
}

async function recognize() {
  if (!canRecognize.value || processing.value) return;

  processing.value = true;
  error.value = '';

  try {
    const sessionReady = isSignedIn()
      ? true
      : isAppRuntime()
        ? await ensureAppSession()
        : await ensureWechatSession();
    if (!sessionReady) {
      error.value = '请先登录，再使用序序相机识别食物';
      if (isAppRuntime()) uni.navigateTo({ url: '/pages/auth/AppAuthPage' });
      return;
    }
    await grantFoodRecognitionConsent();
    const uploadPath = await (imagePreparation ?? compressRecognitionImage(imagePath.value));
    if (uploadPath && uploadPath !== imagePath.value) imagePath.value = uploadPath;
    const contentType = imageContentType(uploadPath || imagePath.value);
    const imageBase64 = await readImageBase64(uploadPath || imagePath.value);
    // Keep the JSON request comfortably below mobile gateway limits. A Base64
    // payload is larger than the original image, so leave room for headers and
    // the model prompt as well.
    if (imageBase64.length > 3_600_000) {
      throw new Error('IMAGE_TOO_LARGE');
    }
    const job = await analyzeFoodImage({ contentType, imageBase64 });

    uni.navigateTo({
      url: `/pages/food-candidates/FoodCandidatesPage?jobId=${encodeURIComponent(job.id)}&imagePath=${encodeURIComponent(imagePath.value)}&mealType=${mealType.value}`,
    });
  } catch (err) {
    error.value = recognitionErrorMessage(err);
    console.error('识别失败:', err);
  } finally {
    processing.value = false;
  }
}

function recognitionErrorMessage(error: unknown) {
  const message = error instanceof Error ? error.message : String(error || '');
  if (message.includes('IMAGE_READ_TIMEOUT')) return '照片读取超时，请重新拍摄或从相册选择一张照片';
  if (/IMAGE_READ_/u.test(message)) return '照片读取失败，请重新拍摄或从相册选择一张照片';
  if (message.includes('IMAGE_TOO_LARGE')) return '照片尺寸较大，请换一张或重新拍摄后再试';
  if (/413|payload|request entity/iu.test(message)) return '照片文件太大，请重新拍摄后再试';
  if (/unauthorized|forbidden|登录|401|403/iu.test(message))
    return '登录状态已过期，请重新登录后再识别';
  if (/VISION_NOT_CONFIGURED|未配置|服务未开通/iu.test(message))
    return '食物识别服务尚未配置，请稍后再试或先用食物库记录';
  if (/NETWORK|TIMEOUT|网络|超时/iu.test(message)) return '暂时没连上服务，请检查网络后重试';
  if (/recognition_failed|识别结果缺少/iu.test(message))
    return '这张照片暂时没识别出清晰食物，请换一张光线更好的照片';
  return '暂时无法完成识别，请重试或改用食物库记录';
}

onLoad((options) => {
  if (options?.mealType && ['breakfast', 'lunch', 'dinner', 'snack'].includes(options.mealType)) {
    mealType.value = options.mealType as MealType;
  }
});
</script>

<style scoped>
.page {
  box-sizing: border-box;
  min-height: 100vh;
  padding: 20rpx 32rpx calc(190rpx + env(safe-area-inset-bottom));
  background: #f5f7f1;
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(20rpx);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* 通用卡片 */
.card {
  background: #ffffff;
  border-radius: 36rpx;
  box-shadow: 0 12rpx 40rpx rgba(46, 125, 79, 0.08);
  margin-bottom: 28rpx;
}

.camera-intro {
  position: relative;
  display: flex;
  flex-direction: row-reverse;
  align-items: center;
  gap: 12rpx;
  min-height: 150rpx;
  margin-bottom: 24rpx;
  padding: 16rpx 20rpx;
  border: 1rpx solid rgba(111, 146, 119, 0.18);
  border-radius: 20rpx;
  background: #f8f6ed;
}
.camera-intro-art {
  display: block;
  flex: 0 0 130rpx;
  width: 130rpx;
  height: auto;
  object-fit: contain;
  border-radius: 16rpx;
}
.camera-intro-copy {
  position: relative;
  z-index: 1;
  flex: 1;
  min-width: 0;
  padding: 0;
}
.camera-intro.has-photo {
  min-height: 112rpx;
}
.camera-intro.has-photo .camera-intro-art {
  width: 96rpx;
  flex-basis: 96rpx;
}
.camera-kicker,
.camera-title,
.camera-caption {
  display: block;
}
.camera-kicker {
  color: #66846f;
  font-size: 22rpx;
  font-weight: 700;
}
.camera-title {
  margin-top: 8rpx;
  color: #294a36;
  font-size: 30rpx;
  font-weight: 800;
  line-height: 1.35;
}
.camera-caption {
  margin-top: 10rpx;
  color: #748679;
  font-size: 19rpx;
  line-height: 1.5;
}

/* 图片选择器 */
.image-picker {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 36rpx 24rpx;
  cursor: pointer;
  transition: transform 0.12s ease;
  animation: fadeIn 0.4s ease 0.2s backwards;
}

.image-picker:active {
  transform: scale(0.97);
}

.picker-icon-wrap {
  width: 112rpx;
  height: 112rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 4rpx dashed #dce7db;
  border-radius: 50%;
  margin-bottom: 20rpx;
}

@keyframes breathe {
  0%,
  100% {
    transform: scale(1);
    opacity: 1;
  }
  50% {
    transform: scale(1.05);
    opacity: 0.9;
  }
}

.picker-icon {
  width: 52rpx;
  height: 52rpx;
  opacity: 0.72;
}

.picker-title {
  font-size: 32rpx;
  font-weight: 800;
  color: #23382b;
  margin-bottom: 16rpx;
}

.picker-hint {
  font-size: 24rpx;
  font-weight: 600;
  color: #68796d;
}

/* 图片预览 */
.image-preview {
  position: relative;
  padding: 20rpx;
  animation: fadeIn 0.4s ease 0.2s backwards;
}

.replace-btn {
  display: flex;
  align-items: center;
  gap: 12rpx;
  padding: 16rpx 32rpx;
  margin-top: 16rpx;
  border: none;
  background: #f2f7f1;
  border-radius: 28rpx;
  transition: transform 0.12s ease;
}

.replace-btn::after {
  border: none;
}

.replace-btn:active {
  transform: scale(0.97);
}

.replace-icon {
  width: 28rpx;
  height: 28rpx;
}

.replace-text {
  font-size: 26rpx;
  font-weight: 800;
  color: #2e7d4f;
}

.image-info {
  margin-top: 16rpx;
  text-align: center;
}

.info-text {
  font-size: 20rpx;
  font-weight: 600;
  color: #68796d;
}

/* 同意条款 */
.consent-section {
  padding: 24rpx;
  animation: fadeIn 0.4s ease 0.3s backwards;
}

.consent-label {
  display: flex;
  align-items: flex-start;
  gap: 16rpx;
  margin-bottom: 16rpx;
}

.consent-checkbox {
  margin-top: 4rpx;
}
.agreement-link {
  color: #236044;
  text-decoration: underline;
}

.consent-text {
  flex: 1;
  font-size: 26rpx;
  font-weight: 600;
  color: #23382b;
  line-height: 1.5;
}

.consent-note {
  font-size: 22rpx;
  font-weight: 600;
  color: #68796d;
  line-height: 1.5;
  padding-left: 52rpx;
}

/* 使用提示 */
.tips-section {
  padding: 32rpx 28rpx;
  animation: fadeIn 0.4s ease 0.4s backwards;
}

.tips-title {
  font-size: 28rpx;
  font-weight: 800;
  color: #23382b;
  margin-bottom: 24rpx;
  display: block;
}

.tips-list {
  display: flex;
  flex-direction: column;
  gap: 20rpx;
}

.tip-item {
  display: flex;
  align-items: center;
  gap: 16rpx;
}

.tip-icon {
  width: 26rpx;
  height: 26rpx;
  flex-shrink: 0;
  opacity: 0.62;
}

.tip-text {
  font-size: 24rpx;
  font-weight: 600;
  color: #68796d;
  line-height: 1.5;
}

/* 错误提示 */
.error-banner {
  display: flex;
  align-items: center;
  gap: 16rpx;
  padding: 24rpx 28rpx;
  background: rgba(224, 169, 62, 0.12);
  border-radius: 24rpx;
  margin-bottom: 28rpx;
  animation: fadeIn 0.3s ease;
}

.error-icon {
  width: 28rpx;
  height: 28rpx;
  flex-shrink: 0;
  opacity: 0.65;
}

.error-text {
  flex: 1;
  font-size: 24rpx;
  font-weight: 600;
  color: #c08826;
  line-height: 1.5;
}

/* 独立的主操作样式，避免全局玻璃按钮覆盖颜色。 */
.camera-action-bar {
  position: fixed;
  z-index: 80;
  left: 0;
  right: 0;
  bottom: 0;
  box-sizing: border-box;
  padding: 16rpx 32rpx calc(20rpx + env(safe-area-inset-bottom));
  border-top: 1rpx solid #d8e3d9;
  background: #fafcf7;
  box-shadow: 0 -8rpx 28rpx rgba(35, 66, 47, 0.07);
}
.action-hint {
  display: block;
  margin-bottom: 12rpx;
  color: #4b6352;
  text-align: center;
  font-size: 22rpx;
  line-height: 1.5;
}
.action-error {
  color: #8a4b24;
}
.camera-submit {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-height: 92rpx;
  margin: 0;
  padding: 22rpx;
  border: none;
  background: #256342;
  color: #ffffff;
  font-size: 30rpx;
  font-weight: 700;
  line-height: 1.5;
  border-radius: 22rpx;
  box-shadow: 0 8rpx 20rpx rgba(37, 99, 66, 0.18);
  transition:
    transform 0.12s ease,
    background-color 0.12s ease;
}

.camera-submit::after {
  border: none;
}

.camera-submit:active {
  background: #1c5034;
  transform: scale(0.99);
}

.camera-submit[disabled] {
  opacity: 1;
  background: #dce7dc;
  color: #435e4a;
  border: 1rpx solid #bdcfbf;
  box-shadow: none;
  transform: none;
}
.manual-search {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12rpx;
  width: 100%;
  margin: 0 0 20rpx;
  padding: 20rpx;
  border: 1rpx solid #cfded1;
  border-radius: 16rpx;
  background: #fff;
  color: #3c6f50;
  font-size: 24rpx;
}
.manual-search::after {
  border: none;
}
.manual-search image {
  width: 28rpx;
  height: 28rpx;
  opacity: 0.65;
}
@media (prefers-reduced-motion: reduce) {
  .camera-intro,
  .image-picker,
  .image-preview,
  .consent-section,
  .tips-section,
  .error-banner,
  .replace-btn,
  .camera-submit {
    animation: none;
    transition: none;
  }
}
</style>
