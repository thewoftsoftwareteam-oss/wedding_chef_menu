import { useEffect, useId, useMemo, useRef, useState, type MouseEvent } from 'react';
import type { EventInquiry, ShopInfo } from '../../types/menu';
import { copyTextToClipboard } from '../../utils/clipboard';
import { formatHandoffMessage, type HandoffSummary } from './handoffSummary';
import { canSharePdfFile, downloadPdfBlob, sharePdfFile } from './pdfActions';
import { generateMenuSummaryPdfBlob } from './pdfSummary';
import {
  buildTelegramChatUrl,
  buildTelegramShareUrl,
  formatTelegramDisplayLabel,
  isTelegramPhoneTarget,
} from './telegramLink';
import {
  validateEventInquiry,
  type InquiryErrors,
  type InquiryField,
} from './validateInquiry';
import styles from './HandoffSection.module.css';

type HandoffSectionProps = {
  summary: HandoffSummary | null;
  inquiry: EventInquiry;
  onInquiryChange: (nextInquiry: EventInquiry) => void;
  shopInfo: ShopInfo;
};

type ActionFeedback = {
  status: 'success' | 'info' | 'error';
  message: string;
};

const FIELD_ORDER: readonly InquiryField[] = [
  'guestName',
  'contact',
  'eventDate',
  'eventLocation',
  'note',
];

export function HandoffSection({
  summary,
  inquiry,
  onInquiryChange,
  shopInfo,
}: HandoffSectionProps) {
  const baseId = useId();
  const [errors, setErrors] = useState<InquiryErrors>({});
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<ActionFeedback | null>(null);

  const supportsPdfShare = useMemo(() => canSharePdfFile(), []);

  const guestNameRef = useRef<HTMLInputElement>(null);
  const contactRef = useRef<HTMLInputElement>(null);
  const eventDateRef = useRef<HTMLInputElement>(null);
  const eventLocationRef = useRef<HTMLInputElement>(null);
  const noteRef = useRef<HTMLTextAreaElement>(null);

  const message = summary ? formatHandoffMessage(summary) : '';

  useEffect(() => {
    setActionFeedback(null);
  }, [message]);

  if (!summary) {
    return null;
  }

  const telegramLabel = formatTelegramDisplayLabel(shopInfo.telegramUsername);
  const isPhoneTarget = isTelegramPhoneTarget(shopInfo.telegramUsername);
  const chatUrl = buildTelegramChatUrl(shopInfo.telegramUsername);
  const { url: shareUrl, isUrlTooLong } = buildTelegramShareUrl(
    shopInfo.telegramUsername,
    message,
  );
  const warningTarget = telegramLabel
    ? isPhoneTarget
      ? `Telegram (${telegramLabel})`
      : `chat ${telegramLabel}`
    : 'Telegram';
  const fallbackChatLabel = telegramLabel
    ? isPhoneTarget
      ? `បើក chat Telegram (${telegramLabel})`
      : `បើក chat ${telegramLabel}`
    : 'បើក chat Telegram';

  function focusField(field: InquiryField) {
    const refs: Record<InquiryField, HTMLElement | null> = {
      guestName: guestNameRef.current,
      contact: contactRef.current,
      eventDate: eventDateRef.current,
      eventLocation: eventLocationRef.current,
      note: noteRef.current,
    };
    refs[field]?.focus();
  }

  function validateBeforeHandoff(): boolean {
    const validation = validateEventInquiry(inquiry);
    if (!validation.isValid) {
      setErrors(validation.errors);
      const firstInvalid = FIELD_ORDER.find((field) => Boolean(validation.errors[field]));
      if (firstInvalid) {
        focusField(firstInvalid);
      }
      return false;
    }
    setErrors({});
    return true;
  }

  function handleFieldChange(field: InquiryField, value: string) {
    onInquiryChange({
      ...inquiry,
      [field]: value,
    });
    if (errors[field]) {
      setErrors((current) => {
        const next = { ...current };
        delete next[field];
        return next;
      });
    }
  }

  function handleFieldBlur(field: InquiryField) {
    const singleResult = validateEventInquiry({ [field]: inquiry[field] });
    setErrors((current) => {
      const next = { ...current };
      if (singleResult.errors[field]) {
        next[field] = singleResult.errors[field];
      } else {
        delete next[field];
      }
      return next;
    });
  }

  function handleTelegramClick(event: MouseEvent<HTMLAnchorElement>) {
    if (!validateBeforeHandoff()) {
      event.preventDefault();
    }
  }

  async function handleCopyMessage() {
    const copied = await copyTextToClipboard(message);
    setActionFeedback(
      copied
        ? {
            status: 'success',
            message: 'បានចម្លងសាររួចរាល់ លោកអ្នកអាចបើក Telegram ដើម្បីបិទភ្ជាប់ផ្ញើបាន។',
          }
        : {
            status: 'error',
            message: 'មិនអាចចម្លងសារដោយស្វ័យប្រវត្តិបានទេ សូមពិនិត្យសារសង្ខេបខាងលើ។',
          },
    );
  }

  async function handleDownloadPdf() {
    if (!summary || isGeneratingPdf || !validateBeforeHandoff()) {
      return;
    }
    setIsGeneratingPdf(true);
    setActionFeedback(null);
    try {
      const blob = await generateMenuSummaryPdfBlob(summary, shopInfo);
      downloadPdfBlob(blob);
      setActionFeedback({
        status: 'success',
        message:
          'បានទាញយក «សន្លឹកមុខម្ហូប.pdf» រួចរាល់។ លោកអ្នកអាចភ្ជាប់ឯកសារនេះផ្ញើក្នុង Telegram ជូនចុងភៅបាន។',
      });
    } catch {
      setActionFeedback({
        status: 'error',
        message: 'មិនអាចបង្កើតឯកសារ PDF បានទេ សូមសាកល្បងម្ដងទៀត ឬប្រើការចម្លងសារ។',
      });
    } finally {
      setIsGeneratingPdf(false);
    }
  }

  async function handleSharePdf() {
    if (!summary || isGeneratingPdf || !validateBeforeHandoff()) {
      return;
    }
    setIsGeneratingPdf(true);
    setActionFeedback(null);
    try {
      const blob = await generateMenuSummaryPdfBlob(summary, shopInfo);
      const outcome = await sharePdfFile(blob, summary);
      if (outcome === 'shared') {
        setActionFeedback({
          status: 'success',
          message: 'បានរៀបចំចែករំលែក «សន្លឹកមុខម្ហូប» រួចរាល់។',
        });
      } else {
        setActionFeedback({
          status: 'info',
          message: 'បានបោះបង់ការចែករំលែក។ លោកអ្នកនៅតែអាចទាញយក PDF បានជានិច្ច។',
        });
      }
    } catch {
      setActionFeedback({
        status: 'error',
        message: 'មិនអាចចែករំលែក PDF ដោយផ្ទាល់បានទេ សូមចុច «ទាញយកសន្លឹកមុខម្ហូប (PDF)» ជំនួសវិញ។',
      });
    } finally {
      setIsGeneratingPdf(false);
    }
  }

  function getFieldIds(field: InquiryField) {
    return {
      inputId: `${baseId}-${field}`,
      errorId: `${baseId}-${field}-error`,
    };
  }

  const guestNameIds = getFieldIds('guestName');
  const contactIds = getFieldIds('contact');
  const eventDateIds = getFieldIds('eventDate');
  const eventLocationIds = getFieldIds('eventLocation');
  const noteIds = getFieldIds('note');

  return (
    <section className={styles.section} aria-labelledby={`${baseId}-heading`}>
      <div className={styles.header}>
        <h3 id={`${baseId}-heading`} className={styles.heading}>
          ព័ត៌មានកម្មវិធី និងការផ្ញើទៅម្ចាស់
        </h3>
        <p className={styles.subtext}>
          {telegramLabel
            ? `ព័ត៌មានខាងក្រោមជាជម្រើស៖ លោកអ្នកអាចទុកទំនេរ ហើយបើក Telegram ទៅកាន់ ${telegramLabel} ឬទាញយកសន្លឹកមុខម្ហូប (PDF) បានភ្លាមៗ។`
            : 'ព័ត៌មានខាងក្រោមជាជម្រើស៖ លោកអ្នកអាចទុកទំនេរ ហើយបើក Telegram ឬទាញយកសន្លឹកមុខម្ហូប (PDF) បានភ្លាមៗ។'}
        </p>
      </div>

      <div className={styles.formGrid}>
        <div className={styles.field}>
          <label htmlFor={guestNameIds.inputId} className={styles.label}>
            ឈ្មោះភ្ញៀវ <span className={styles.optional}>(ជាជម្រើស)</span>
          </label>
          <input
            ref={guestNameRef}
            id={guestNameIds.inputId}
            type="text"
            className={`${styles.input} ${errors.guestName ? styles.inputError : ''}`}
            value={inquiry.guestName ?? ''}
            onChange={(event) => handleFieldChange('guestName', event.target.value)}
            onBlur={() => handleFieldBlur('guestName')}
            autoComplete="name"
            placeholder="ឧ. សុខ ចាន់ដា"
            aria-invalid={Boolean(errors.guestName)}
            aria-describedby={errors.guestName ? guestNameIds.errorId : undefined}
          />
          {errors.guestName ? (
            <p id={guestNameIds.errorId} className={styles.errorText}>
              {errors.guestName}
            </p>
          ) : null}
        </div>

        <div className={styles.field}>
          <label htmlFor={contactIds.inputId} className={styles.label}>
            លេខទំនាក់ទំនង ឬ Telegram <span className={styles.optional}>(ជាជម្រើស)</span>
          </label>
          <input
            ref={contactRef}
            id={contactIds.inputId}
            type="text"
            className={`${styles.input} ${errors.contact ? styles.inputError : ''}`}
            value={inquiry.contact ?? ''}
            onChange={(event) => handleFieldChange('contact', event.target.value)}
            onBlur={() => handleFieldBlur('contact')}
            autoComplete="tel"
            placeholder="ឧ. 092 98 23 00 ឬ @username"
            aria-invalid={Boolean(errors.contact)}
            aria-describedby={errors.contact ? contactIds.errorId : undefined}
          />
          {errors.contact ? (
            <p id={contactIds.errorId} className={styles.errorText}>
              {errors.contact}
            </p>
          ) : null}
        </div>

        <div className={styles.field}>
          <label htmlFor={eventDateIds.inputId} className={styles.label}>
            ថ្ងៃកម្មវិធី <span className={styles.optional}>(ជាជម្រើស)</span>
          </label>
          <input
            ref={eventDateRef}
            id={eventDateIds.inputId}
            type="date"
            className={`${styles.input} ${errors.eventDate ? styles.inputError : ''}`}
            value={inquiry.eventDate ?? ''}
            onChange={(event) => handleFieldChange('eventDate', event.target.value)}
            onBlur={() => handleFieldBlur('eventDate')}
            aria-invalid={Boolean(errors.eventDate)}
            aria-describedby={errors.eventDate ? eventDateIds.errorId : undefined}
          />
          {errors.eventDate ? (
            <p id={eventDateIds.errorId} className={styles.errorText}>
              {errors.eventDate}
            </p>
          ) : null}
        </div>

        <div className={styles.field}>
          <label htmlFor={eventLocationIds.inputId} className={styles.label}>
            ទីកន្លែងកម្មវិធី <span className={styles.optional}>(ជាជម្រើស)</span>
          </label>
          <input
            ref={eventLocationRef}
            id={eventLocationIds.inputId}
            type="text"
            className={`${styles.input} ${errors.eventLocation ? styles.inputError : ''}`}
            value={inquiry.eventLocation ?? ''}
            onChange={(event) => handleFieldChange('eventLocation', event.target.value)}
            onBlur={() => handleFieldBlur('eventLocation')}
            placeholder="ឧ. ស្រុកបន្ទាយស្រី ខេត្តសៀមរាប"
            aria-invalid={Boolean(errors.eventLocation)}
            aria-describedby={errors.eventLocation ? eventLocationIds.errorId : undefined}
          />
          {errors.eventLocation ? (
            <p id={eventLocationIds.errorId} className={styles.errorText}>
              {errors.eventLocation}
            </p>
          ) : null}
        </div>

        <div className={`${styles.field} ${styles.fieldFull}`}>
          <label htmlFor={noteIds.inputId} className={styles.label}>
            កំណត់សម្គាល់ <span className={styles.optional}>(ជាជម្រើស)</span>
          </label>
          <textarea
            ref={noteRef}
            id={noteIds.inputId}
            rows={3}
            className={`${styles.textarea} ${errors.note ? styles.inputError : ''}`}
            value={inquiry.note ?? ''}
            onChange={(event) => handleFieldChange('note', event.target.value)}
            onBlur={() => handleFieldBlur('note')}
            placeholder="ឧ. ចំនួនតុ ឬការកែសម្រួលរសជាតិបន្ថែម..."
            aria-invalid={Boolean(errors.note)}
            aria-describedby={errors.note ? noteIds.errorId : undefined}
          />
          {errors.note ? (
            <p id={noteIds.errorId} className={styles.errorText}>
              {errors.note}
            </p>
          ) : null}
        </div>
      </div>

      <div className={styles.previewSection}>
        <p className={styles.previewLabel}>សារសង្ខេបសម្រាប់ផ្ញើ</p>
        <pre className={styles.previewBox}>{message}</pre>
      </div>

      {isUrlTooLong ? (
        <p className={styles.warningBox} role="note">
          សារមានប្រវែងវែង តំណ Telegram អាចកាត់ខ្លីលើឧបករណ៍ខ្លះ។ សូមចុច «ចម្លងសារសម្រាប់ Telegram»
          ឬទាញយក PDF រួចភ្ជាប់ផ្ញើក្នុង {warningTarget}។
        </p>
      ) : null}

      <div className={styles.actionGroup}>
        <a
          href={shareUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.telegramButton}
          onClick={handleTelegramClick}
        >
          ផ្ញើទៅម្ចាស់តាម Telegram
        </a>

        <div className={styles.pdfActions}>
          <button
            type="button"
            className={styles.pdfButton}
            disabled={isGeneratingPdf}
            aria-busy={isGeneratingPdf}
            onClick={() => void handleDownloadPdf()}
          >
            {isGeneratingPdf ? 'កំពុងបង្កើត PDF...' : 'ទាញយកសន្លឹកមុខម្ហូប (PDF)'}
          </button>

          {supportsPdfShare ? (
            <button
              type="button"
              className={styles.secondaryButton}
              disabled={isGeneratingPdf}
              aria-busy={isGeneratingPdf}
              onClick={() => void handleSharePdf()}
            >
              {isGeneratingPdf ? 'កំពុងបង្កើត PDF...' : 'ចែករំលែក PDF'}
            </button>
          ) : null}
        </div>

        <div className={styles.fallbackActions}>
          <button
            type="button"
            className={styles.secondaryButton}
            onClick={() => void handleCopyMessage()}
          >
            ចម្លងសារសម្រាប់ Telegram
          </button>
          <a
            href={chatUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.secondaryLink}
          >
            {fallbackChatLabel}
          </a>
        </div>
      </div>

      <p className={styles.telegramNotice}>
        ចំណាំ៖ ការបើក Telegram គ្រាន់តែបំពេញសារជាមុនប៉ុណ្ណោះ លោកអ្នកត្រូវចុច Send នៅក្នុង Telegram
        ដោយខ្លួនឯង (គេហទំព័រមិនអាចបញ្ជាក់ការទទួលសារទេ)។ ឯកសារ PDF «សន្លឹកមុខម្ហូប»
        ប្រើសម្រាប់ពិគ្រោះជាមួយចុងភៅ មិនមែនវិក្កយបត្រទូទាត់ឡើយ។
      </p>

      {actionFeedback ? (
        <p
          role="status"
          aria-live="polite"
          className={`${styles.feedback} ${
            actionFeedback.status === 'error'
              ? styles.feedbackError
              : actionFeedback.status === 'info'
                ? styles.feedbackInfo
                : styles.feedbackSuccess
          }`}
        >
          {actionFeedback.message}
        </p>
      ) : null}
    </section>
  );
}
