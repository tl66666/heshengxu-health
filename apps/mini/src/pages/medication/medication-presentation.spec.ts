import { describe, expect, it } from 'vitest';
import pageSource from './MedicationManagePage.vue?raw';

describe('medication page presentation contracts', () => {
  it('renders the shared watercolor medication illustration in every reminder row', () => {
    expect(pageSource).toContain('class="med-icon"');
    expect(pageSource).toContain('/static/icons/watercolor/medication.png');
    expect(pageSource).toContain('v-for="item in medications"');
    expect(pageSource).not.toContain('@tap="openForm">＋</button>');
  });

  it('shows the complete companion artwork without a fixed crop', () => {
    expect(pageSource).toContain('/static/illustrations/medication-companion-banner.png');
    expect(pageSource).toContain('class="companion-banner"');
    expect(pageSource).toMatch(/src="\/static\/illustrations\/medication-companion-banner\.png"\s+mode="widthFix"/);
  });

  it('keeps real reminder editing and check-in actions intact', () => {
    expect(pageSource).toContain('saveMedicationReminder');
    expect(pageSource).toContain('setMedicationCheckin');
    expect(pageSource).toContain('deleteMedicationReminder');
    expect(pageSource).toContain('editingId');
  });
});
