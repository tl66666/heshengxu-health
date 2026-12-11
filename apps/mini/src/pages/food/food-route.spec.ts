import { describe, expect, it } from 'vitest';
import legacyFoodPage from './FoodDetailPage.vue?raw';
import { goalRoutes } from '../../features/health-profile/health-profile.types.js';

describe('diet navigation', () => {
  it('opens real meal records from the energy goal and keeps old links compatible', () => {
    expect(goalRoutes.energy).toBe('/pages/food-summary/FoodSummaryPage');
    expect(legacyFoodPage).toContain('uni.redirectTo');
    expect(legacyFoodPage).toContain('/pages/food-summary/FoodSummaryPage');
    expect(legacyFoodPage).not.toContain('>1450<');
  });
});
