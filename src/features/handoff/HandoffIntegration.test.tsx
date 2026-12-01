import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../app/App';
import { SITE_INFO } from '../../data/site';
import { STORAGE_KEY } from '../basket/basketStorage';
import type { HandoffSummary } from './handoffSummary';
import { HandoffSection } from './HandoffSection';
import * as pdfActions from './pdfActions';
import * as pdfSummary from './pdfSummary';

describe('Handoff integration', { timeout: 15_000 }, () => {
  beforeEach(() => {
    window.localStorage.clear();
    Object.defineProperty(navigator, 'canShare', {
      value: undefined,
      configurable: true,
    });
    Object.defineProperty(navigator, 'share', {
      value: undefined,
      configurable: true,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('hides handoff when basket is empty and renders live preview + Telegram 096 49 78 343 link when populated', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'បើកកន្ត្រកម្ហូប (០ មុខ)' }));
    const emptyDialog = screen.getByRole('dialog');
    expect(within(emptyDialog).queryByText('ព័ត៌មានកម្មវិធី និងការផ្ញើទៅម្ចាស់')).not.toBeInTheDocument();
    expect(within(emptyDialog).queryByRole('link', { name: 'ផ្ញើទៅម្ចាស់តាម Telegram' })).not.toBeInTheDocument();
    await user.keyboard('{Escape}');

    await user.click(screen.getByRole('button', { name: 'រើស ប្រហិតស្រួយ ដាក់ក្នុងកន្ត្រក' }));
    await user.click(screen.getByRole('button', { name: 'បើកកន្ត្រកម្ហូប (១ មុខ)' }));

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('ព័ត៌មានកម្មវិធី និងការផ្ញើទៅម្ចាស់')).toBeInTheDocument();
    expect(within(dialog).getByText(/បើក Telegram ទៅកាន់ 096 49 78 343/)).toBeInTheDocument();
    expect(within(dialog).getByText(/ត្រូវចុច Send នៅក្នុង Telegram/)).toBeInTheDocument();
    expect(within(dialog).queryByText(/បានផ្ញើជោគជ័យ/)).not.toBeInTheDocument();

    // Blank optional fields allow navigation & populate Telegram URL accurately
    const telegramLink = within(dialog).getByRole('link', { name: 'ផ្ញើទៅម្ចាស់តាម Telegram' });
    const href = telegramLink.getAttribute('href') ?? '';
    expect(href.startsWith('https://t.me/+855964978343?text=')).toBe(true);
    expect(decodeURIComponent(href.split('?text=')[1])).toContain('ប្រហិតស្រួយ');

    // Fill optional guest inquiry fields and verify live summary updates while localStorage remains dishIds-only
    await user.type(within(dialog).getByLabelText(/ឈ្មោះភ្ញៀវ/), 'សុខ ចាន់ដា');
    await user.type(within(dialog).getByLabelText(/លេខទំនាក់ទំនង/), '092 98 23 00');
    await user.type(within(dialog).getByLabelText(/កំណត់សម្គាល់/), 'សូមធ្វើរសជាតិស្រាល');

    const updatedHref = telegramLink.getAttribute('href') ?? '';
    const decoded = decodeURIComponent(updatedHref.split('?text=')[1]);
    expect(decoded).toContain('ឈ្មោះភ្ញៀវ៖ សុខ ចាន់ដា');
    expect(decoded).toContain('លេខទំនាក់ទំនង៖ 092 98 23 00');
    expect(decoded).toContain('កំណត់សម្គាល់៖ សូមធ្វើរសជាតិស្រាល');

    expect(window.localStorage.getItem(STORAGE_KEY)).toBe('{"dishIds":["dish-01"]}');

    // Direct chat fallback points to +855964978343 with human-readable 096 49 78 343 and zero @+
    const directChatLink = within(dialog).getByRole('link', {
      name: 'បើក chat Telegram (096 49 78 343)',
    });
    expect(directChatLink).toHaveAttribute('href', 'https://t.me/+855964978343');
    expect(dialog.textContent).not.toContain('@+');

    // Ensure clicking valid Telegram link does not call preventDefault (prevent actual browser nav cleanly at document)
    let defaultPrevented = true;
    const guardNav = (e: MouseEvent) => {
      defaultPrevented = e.defaultPrevented;
      e.preventDefault();
    };
    document.addEventListener('click', guardNav);
    fireEvent.click(telegramLink);
    document.removeEventListener('click', guardNav);
    expect(defaultPrevented).toBe(false);
  });

  it('blocks invalid optional contact on Telegram click, focuses first invalid field, and copies fallback message', async () => {
    const user = userEvent.setup();
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ dishIds: ['dish-01'] }));

    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: writeTextMock },
      configurable: true,
    });

    const { unmount } = render(<App />);
    await user.click(screen.getByRole('button', { name: 'បើកកន្ត្រកម្ហូប (១ មុខ)' }));
    const dialog = screen.getByRole('dialog');

    const contactInput = within(dialog).getByLabelText(/លេខទំនាក់ទំនង/);
    await user.type(contactInput, '12');

    const telegramLink = within(dialog).getByRole('link', { name: 'ផ្ញើទៅម្ចាស់តាម Telegram' });
    let wasPrevented = false;
    const guardNav = (e: MouseEvent) => {
      wasPrevented = e.defaultPrevented;
      e.preventDefault();
    };
    document.addEventListener('click', guardNav);
    fireEvent.click(telegramLink);
    document.removeEventListener('click', guardNav);

    expect(wasPrevented).toBe(true);
    expect(contactInput).toHaveAttribute('aria-invalid', 'true');
    expect(contactInput).toHaveFocus();
    const describedById = contactInput.getAttribute('aria-describedby');
    expect(describedById).toBeTruthy();
    expect(document.getElementById(describedById!)?.textContent).toContain('៨–១៥ ខ្ទង់');

    // Fixing contact clears error cleanly
    await user.clear(contactInput);
    expect(contactInput).toHaveAttribute('aria-invalid', 'false');

    // Copy message fallback
    await user.click(within(dialog).getByRole('button', { name: 'ចម្លងសារសម្រាប់ Telegram' }));
    expect(writeTextMock).toHaveBeenCalledTimes(1);
    expect(writeTextMock.mock.calls[0][0]).toContain('សន្លឹកមុខម្ហូប');
    expect(within(dialog).getByRole('status')).toHaveTextContent('បានចម្លងសាររួចរាល់');

    // Verify inquiry state is ephemeral (not persisted across reload)
    unmount();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'បើកកន្ត្រកម្ហូប (១ មុខ)' }));
    expect(screen.getByLabelText(/លេខទំនាក់ទំនង/)).toHaveValue('');
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe('{"dishIds":["dish-01"]}');
  });

  it('validates inquiry before PDF download, downloads PDF when valid, and hides Share when unsupported', async () => {
    const user = userEvent.setup();
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ dishIds: ['dish-01'] }));

    let resolveBlob!: (blob: Blob) => void;
    const pendingBlob = new Promise<Blob>((resolve) => {
      resolveBlob = resolve;
    });
    const pdfSpy = vi
      .spyOn(pdfSummary, 'generateMenuSummaryPdfBlob')
      .mockReturnValueOnce(pendingBlob);
    const downloadSpy = vi.spyOn(pdfActions, 'downloadPdfBlob').mockImplementation(() => {});

    render(<App />);
    await user.click(screen.getByRole('button', { name: 'បើកកន្ត្រកម្ហូប (១ មុខ)' }));
    const dialog = screen.getByRole('dialog');

    expect(
      within(dialog).queryByRole('button', { name: 'ចែករំលែក PDF' }),
    ).not.toBeInTheDocument();

    // Invalid optional contact blocks PDF generation & focuses first invalid field
    const contactInput = within(dialog).getByLabelText(/លេខទំនាក់ទំនង/);
    await user.type(contactInput, 'bad');
    await user.click(within(dialog).getByRole('button', { name: 'ទាញយកសន្លឹកមុខម្ហូប (PDF)' }));
    expect(pdfSpy).not.toHaveBeenCalled();
    expect(contactInput).toHaveAttribute('aria-invalid', 'true');
    expect(contactInput).toHaveFocus();

    // Clear invalid field -> blank optional inquiry permits PDF download
    await user.clear(contactInput);
    const pdfButton = within(dialog).getByRole('button', {
      name: 'ទាញយកសន្លឹកមុខម្ហូប (PDF)',
    });
    await user.click(pdfButton);

    expect(pdfSpy).toHaveBeenCalledTimes(1);
    expect(pdfButton).toBeDisabled();
    expect(pdfButton).toHaveAttribute('aria-busy', 'true');
    expect(pdfButton).toHaveTextContent('កំពុងបង្កើត PDF...');

    resolveBlob(new Blob(['%PDF-1.4'], { type: 'application/pdf' }));
    await waitFor(() => {
      expect(downloadSpy).toHaveBeenCalledTimes(1);
      expect(within(dialog).getByRole('status')).toHaveTextContent('សន្លឹកមុខម្ហូប.pdf');
    });
    expect(pdfButton).not.toBeDisabled();
  });

  it('shows Web Share PDF button only when supported and handles AbortError without error banner', async () => {
    const user = userEvent.setup();
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ dishIds: ['dish-01'] }));

    Object.defineProperty(navigator, 'canShare', {
      value: vi.fn().mockReturnValue(true),
      configurable: true,
    });
    Object.defineProperty(navigator, 'share', {
      value: vi
        .fn()
        .mockRejectedValueOnce(Object.assign(new Error('Cancelled'), { name: 'AbortError' })),
      configurable: true,
    });

    vi.spyOn(pdfSummary, 'generateMenuSummaryPdfBlob').mockResolvedValue(
      new Blob(['%PDF-1.4'], { type: 'application/pdf' }),
    );

    render(<App />);
    await user.click(screen.getByRole('button', { name: 'បើកកន្ត្រកម្ហូប (១ មុខ)' }));
    const dialog = screen.getByRole('dialog');

    const shareButton = within(dialog).getByRole('button', { name: 'ចែករំលែក PDF' });
    await user.click(shareButton);

    await waitFor(() => {
      const status = within(dialog).getByRole('status');
      expect(status).toHaveTextContent('បានបោះបង់ការចែករំលែក');
      expect(status).not.toHaveTextContent('មិនអាច');
    });
  });

  it('carries package-only and mixed package + dish selections into Telegram 096 49 78 343 URL and PDF generation', async () => {
    const user = userEvent.setup();
    const pdfSpy = vi
      .spyOn(pdfSummary, 'generateMenuSummaryPdfBlob')
      .mockResolvedValue(new Blob(['%PDF-1.4'], { type: 'application/pdf' }));
    const downloadSpy = vi.spyOn(pdfActions, 'downloadPdfBlob').mockImplementation(() => {});

    render(<App />);

    await user.click(
      screen.getByRole('button', { name: 'រើស កញ្ចប់មង្គលការប្រពៃណី ដាក់ក្នុងកន្ត្រក' }),
    );
    await user.click(screen.getByRole('button', { name: 'បើកកន្ត្រកម្ហូប (១ ឈុត)' }));

    const dialog = screen.getByRole('dialog');
    const telegramLink = within(dialog).getByRole('link', { name: 'ផ្ញើទៅម្ចាស់តាម Telegram' });
    const pkgOnlyHref = telegramLink.getAttribute('href') ?? '';
    expect(pkgOnlyHref.startsWith('https://t.me/+855964978343?text=')).toBe(true);
    expect(pkgOnlyHref).not.toContain('@+');
    const pkgOnlyDecoded = decodeURIComponent(pkgOnlyHref.split('?text=')[1]);
    expect(pkgOnlyDecoded).toContain('១ ឈុត');
    expect(pkgOnlyDecoded).toContain('កញ្ចប់មង្គលការប្រពៃណី');
    expect(pkgOnlyDecoded).toContain('បង្អែមលតឆិត');
    expect(pkgOnlyDecoded).not.toMatch(/[$៛]|USD|KHR|វិក្កយបត្រ|ទូទាត់/);

    await user.click(within(dialog).getByRole('button', { name: 'ទាញយកសន្លឹកមុខម្ហូប (PDF)' }));
    await waitFor(() => {
      expect(pdfSpy).toHaveBeenCalledTimes(1);
      expect(downloadSpy).toHaveBeenCalledTimes(1);
    });
    expect(pdfSpy.mock.calls[0][0].packages).toHaveLength(1);
    expect(pdfSpy.mock.calls[0][0].dishes).toHaveLength(0);

    await user.keyboard('{Escape}');
    await user.click(
      screen.getByRole('button', { name: 'រើស ប្រហិតស្រួយ ដាក់ក្នុងកន្ត្រក' }),
    );
    await user.click(
      screen.getByRole('button', { name: 'បើកកន្ត្រកម្ហូប (១ ឈុត • ១ មុខ)' }),
    );

    const mixedDialog = screen.getByRole('dialog');
    await user.type(within(mixedDialog).getByLabelText(/ឈ្មោះភ្ញៀវ/), 'សុខ ចាន់ដា');
    const mixedHref = within(mixedDialog)
      .getByRole('link', { name: 'ផ្ញើទៅម្ចាស់តាម Telegram' })
      .getAttribute('href')!;
    expect(mixedHref.startsWith('https://t.me/+855964978343?text=')).toBe(true);
    const mixedDecoded = decodeURIComponent(mixedHref.split('?text=')[1]);
    expect(mixedDecoded).toContain('១ ឈុត • ១ មុខ');
    expect(mixedDecoded).toContain('ឈ្មោះភ្ញៀវ៖ សុខ ចាន់ដា');
    expect(mixedDecoded).toContain('កញ្ចប់មង្គលការប្រពៃណី');
    expect(mixedDecoded).toContain('មុខម្ហូបរើសបន្ថែម');
    expect(mixedDecoded).toContain('ប្រហិតស្រួយ');

    // EventInquiry stays ephemeral; localStorage stores only IDs
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe(
      '{"dishIds":["dish-01"],"packageIds":["pkg-traditional"]}',
    );
  });

  it('renders phone and @vannceo username long-URL warnings, fallback links, and blank-target subtext cleanly', () => {
    const longSummary: HandoffSummary = {
      title: 'សន្លឹកមុខម្ហូប',
      shopName: SITE_INFO.shopName,
      ownerName: SITE_INFO.ownerName,
      phones: SITE_INFO.phones,
      packages: [],
      packageCount: 0,
      dishes: [{ order: 1, id: 'dish-01', name: 'ប្រហិតស្រួយ' }],
      totalCount: 1,
      inquiry: { note: 'ក'.repeat(1500) },
    };

    const { rerender, container } = render(
      <HandoffSection
        summary={longSummary}
        inquiry={{ note: 'ក'.repeat(1500) }}
        onInquiryChange={() => {}}
        shopInfo={SITE_INFO}
      />,
    );

    expect(screen.getByText(/បើក Telegram ទៅកាន់ 096 49 78 343/)).toBeInTheDocument();
    expect(screen.getByRole('note')).toHaveTextContent(
      'ភ្ជាប់ផ្ញើក្នុង Telegram (096 49 78 343)។',
    );
    expect(screen.getByRole('link', { name: 'បើក chat Telegram (096 49 78 343)' })).toHaveAttribute(
      'href',
      'https://t.me/+855964978343',
    );
    expect(
      screen.getByRole('link', { name: 'ផ្ញើទៅម្ចាស់តាម Telegram' }).getAttribute('href'),
    ).toMatch(/^https:\/\/t\.me\/\+855964978343\?text=/);
    expect(container.textContent).not.toContain('@+');

    rerender(
      <HandoffSection
        summary={longSummary}
        inquiry={{ note: 'ក'.repeat(1500) }}
        onInquiryChange={() => {}}
        shopInfo={{ ...SITE_INFO, telegramUsername: '@vannceo' }}
      />,
    );

    expect(screen.getByText(/បើក Telegram ទៅកាន់ @vannceo/)).toBeInTheDocument();
    expect(screen.getByRole('note')).toHaveTextContent('ភ្ជាប់ផ្ញើក្នុង chat @vannceo។');
    expect(screen.getByRole('link', { name: 'បើក chat @vannceo' })).toHaveAttribute(
      'href',
      'https://t.me/vannceo',
    );
    expect(
      screen.getByRole('link', { name: 'ផ្ញើទៅម្ចាស់តាម Telegram' }).getAttribute('href'),
    ).toMatch(/^https:\/\/t\.me\/vannceo\?text=/);

    rerender(
      <HandoffSection
        summary={longSummary}
        inquiry={{ note: 'ក'.repeat(1500) }}
        onInquiryChange={() => {}}
        shopInfo={{ ...SITE_INFO, telegramUsername: '' }}
      />,
    );

    expect(screen.getByText(/បើក Telegram ឬទាញយកសន្លឹកមុខម្ហូប/)).toBeInTheDocument();
    expect(screen.getByRole('note')).toHaveTextContent('ភ្ជាប់ផ្ញើក្នុង Telegram។');
    expect(screen.getByRole('link', { name: 'បើក chat Telegram' })).toHaveAttribute(
      'href',
      'https://t.me/',
    );
  });
});
