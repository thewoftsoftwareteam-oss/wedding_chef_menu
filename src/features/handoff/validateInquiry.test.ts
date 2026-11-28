import { describe, expect, it } from 'vitest';
import { validateEventInquiry } from './validateInquiry';

describe('validateEventInquiry', () => {
  const refDate = new Date(2026, 10, 28, 22, 30, 0);

  it('passes when all optional inquiry fields are empty or whitespace', () => {
    expect(validateEventInquiry({}, refDate)).toEqual({ isValid: true, errors: {} });
    expect(
      validateEventInquiry(
        { guestName: '  ', contact: '', eventDate: '', eventLocation: '  ', note: '' },
        refDate,
      ),
    ).toEqual({ isValid: true, errors: {} });
  });

  it('accepts valid phone numbers, Telegram handles, today/future local dates, and bounded text', () => {
    const result = validateEventInquiry(
      {
        guestName: 'សុខ ចាន់ដា',
        contact: '092 98 23 00',
        eventDate: '2026-11-28',
        eventLocation: 'ឃុំខ្នារសណ្តាយ សៀមរាប',
        note: 'សម្រាប់ពិធីមង្គលការ',
      },
      refDate,
    );
    expect(result).toEqual({ isValid: true, errors: {} });

    const tgResult = validateEventInquiry(
      {
        contact: '@sok_dara99',
        eventDate: '2026-12-05',
      },
      refDate,
    );
    expect(tgResult).toEqual({ isValid: true, errors: {} });
  });

  it('rejects invalid contact, impossible calendar dates, past dates, and over-limit lengths', () => {
    const badContact = validateEventInquiry({ contact: '123' }, refDate);
    expect(badContact.isValid).toBe(false);
    expect(badContact.errors.contact).toBeTruthy();

    const badHandle = validateEventInquiry({ contact: '@ab' }, refDate);
    expect(badHandle.isValid).toBe(false);
    expect(badHandle.errors.contact).toBeTruthy();

    const badCalendarDate = validateEventInquiry({ eventDate: '2026-02-30' }, refDate);
    expect(badCalendarDate.isValid).toBe(false);
    expect(badCalendarDate.errors.eventDate).toBeTruthy();

    const pastDate = validateEventInquiry({ eventDate: '2026-11-27' }, refDate);
    expect(pastDate.isValid).toBe(false);
    expect(pastDate.errors.eventDate).toBeTruthy();

    const longFields = validateEventInquiry(
      {
        guestName: 'ក'.repeat(101),
        eventLocation: 'ខ'.repeat(201),
        note: 'គ'.repeat(501),
      },
      refDate,
    );
    expect(longFields.isValid).toBe(false);
    expect(longFields.errors.guestName).toBeTruthy();
    expect(longFields.errors.eventLocation).toBeTruthy();
    expect(longFields.errors.note).toBeTruthy();
  });
});
