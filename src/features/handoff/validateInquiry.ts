import type { EventInquiry } from '../../types/menu';

export type InquiryField = keyof EventInquiry;
export type InquiryErrors = Partial<Record<InquiryField, string>>;

export type InquiryValidationResult = {
  isValid: boolean;
  errors: InquiryErrors;
};

const MAX_GUEST_NAME_LENGTH = 100;
const MAX_CONTACT_LENGTH = 50;
const MAX_LOCATION_LENGTH = 200;
const MAX_NOTE_LENGTH = 500;
const TELEGRAM_HANDLE_RE = /^@[a-zA-Z0-9_]{5,32}$/;
const PHONE_CHARS_RE = /^[\d\s+\-()]+$/;
const DATE_ISO_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

function isValidContact(value: string): boolean {
  if (value.length > MAX_CONTACT_LENGTH) {
    return false;
  }
  if (value.startsWith('@')) {
    return TELEGRAM_HANDLE_RE.test(value);
  }
  if (!PHONE_CHARS_RE.test(value)) {
    return false;
  }
  const digitCount = value.replace(/\D/g, '').length;
  return digitCount >= 8 && digitCount <= 15;
}

function parseLocalIsoDate(value: string): Date | null {
  const match = DATE_ISO_RE.exec(value);
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

export function validateEventInquiry(
  inquiry: EventInquiry,
  referenceDate: Date = new Date(),
): InquiryValidationResult {
  const errors: InquiryErrors = {};

  const guestName = inquiry.guestName?.trim() ?? '';
  if (guestName && guestName.length > MAX_GUEST_NAME_LENGTH) {
    errors.guestName = 'ឈ្មោះភ្ញៀវមិនត្រូវលើសពី ១០០ តួអក្សរទេ';
  }

  const contact = inquiry.contact?.trim() ?? '';
  if (contact && !isValidContact(contact)) {
    errors.contact = 'សូមបញ្ចូលលេខទូរស័ព្ទ (៨–១៥ ខ្ទង់) ឬ @username Telegram ឱ្យបានត្រឹមត្រូវ';
  }

  const eventDate = inquiry.eventDate?.trim() ?? '';
  if (eventDate) {
    const parsed = parseLocalIsoDate(eventDate);
    if (!parsed) {
      errors.eventDate = 'សូមជ្រើសរើសកាលបរិច្ឆេទកម្មវិធីឱ្យបានត្រឹមត្រូវ';
    } else {
      const localToday = new Date(
        referenceDate.getFullYear(),
        referenceDate.getMonth(),
        referenceDate.getDate(),
      );
      if (parsed.getTime() < localToday.getTime()) {
        errors.eventDate = 'ថ្ងៃកម្មវិធីមិនអាចនៅពីមុនថ្ងៃនេះបានទេ';
      }
    }
  }

  const eventLocation = inquiry.eventLocation?.trim() ?? '';
  if (eventLocation && eventLocation.length > MAX_LOCATION_LENGTH) {
    errors.eventLocation = 'ទីកន្លែងកម្មវិធីមិនត្រូវលើសពី ២០០ តួអក្សរទេ';
  }

  const note = inquiry.note?.trim() ?? '';
  if (note && note.length > MAX_NOTE_LENGTH) {
    errors.note = 'កំណត់សម្គាល់មិនត្រូវលើសពី ៥០០ តួអក្សរទេ';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}
