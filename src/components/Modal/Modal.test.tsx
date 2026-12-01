import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Modal } from './Modal';
import styles from './Modal.module.css';

type TouchPoint = {
  clientX: number;
  clientY: number;
};

function dispatchTouch(
  target: EventTarget,
  type: 'touchstart' | 'touchmove' | 'touchend' | 'touchcancel',
  touches: TouchPoint[],
): boolean {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'touches', {
    value: touches,
    configurable: true,
  });
  return target.dispatchEvent(event);
}

function mockScrollMetrics(
  element: Element,
  metrics: { clientHeight: number; scrollHeight: number; scrollTop?: number },
) {
  let currentScrollTop = metrics.scrollTop ?? 0;
  Object.defineProperty(element, 'clientHeight', {
    configurable: true,
    get: () => metrics.clientHeight,
  });
  Object.defineProperty(element, 'scrollHeight', {
    configurable: true,
    get: () => metrics.scrollHeight,
  });
  Object.defineProperty(element, 'scrollTop', {
    configurable: true,
    get: () => currentScrollTop,
    set: (value: number) => {
      currentScrollTop = value;
    },
  });
}

describe('Modal', () => {
  afterEach(() => {
    document.documentElement.style.overflow = '';
    document.documentElement.style.overscrollBehavior = '';
    document.body.style.overflow = '';
    document.body.style.overscrollBehavior = '';
    document.body.style.paddingRight = '';
    vi.restoreAllMocks();
  });

  it('leaves html and body inline styles untouched when closed', () => {
    render(
      <Modal isOpen={false} labelledBy="modal-title" onClose={() => {}}>
        <h2 id="modal-title">មាតិកា</h2>
      </Modal>,
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.documentElement.style.overflow).toBe('');
    expect(document.documentElement.style.overscrollBehavior).toBe('');
    expect(document.body.style.overflow).toBe('');
    expect(document.body.style.overscrollBehavior).toBe('');
    expect(document.body.style.paddingRight).toBe('');
  });

  it('locks html/body scroll while open and restores pre-existing inline styles on close and unmount', () => {
    document.documentElement.style.overflow = 'auto';
    document.documentElement.style.overscrollBehavior = 'auto';
    document.body.style.overflow = 'visible';
    document.body.style.overscrollBehavior = 'contain';
    document.body.style.paddingRight = '8px';

    const { rerender, unmount } = render(
      <Modal isOpen labelledBy="modal-title" onClose={() => {}}>
        <h2 id="modal-title">ផ្ទាំងព័ត៌មាន</h2>
      </Modal>,
    );

    expect(document.documentElement.style.overflow).toBe('hidden');
    expect(document.documentElement.style.overscrollBehavior).toBe('none');
    expect(document.body.style.overflow).toBe('clip');
    expect(document.body.style.overscrollBehavior).toBe('none');

    rerender(
      <Modal isOpen={false} labelledBy="modal-title" onClose={() => {}}>
        <h2 id="modal-title">ផ្ទាំងព័ត៌មាន</h2>
      </Modal>,
    );

    expect(document.documentElement.style.overflow).toBe('auto');
    expect(document.documentElement.style.overscrollBehavior).toBe('auto');
    expect(document.body.style.overflow).toBe('visible');
    expect(document.body.style.overscrollBehavior).toBe('contain');
    expect(document.body.style.paddingRight).toBe('8px');

    rerender(
      <Modal isOpen labelledBy="modal-title" onClose={() => {}}>
        <h2 id="modal-title">ផ្ទាំងព័ត៌មាន</h2>
      </Modal>,
    );
    expect(document.documentElement.style.overflow).toBe('hidden');
    expect(document.body.style.overflow).toBe('clip');

    unmount();
    expect(document.documentElement.style.overflow).toBe('auto');
    expect(document.documentElement.style.overscrollBehavior).toBe('auto');
    expect(document.body.style.overflow).toBe('visible');
    expect(document.body.style.overscrollBehavior).toBe('contain');
    expect(document.body.style.paddingRight).toBe('8px');
  });

  it('compensates body paddingRight for classic scrollbars while skipping zero clientWidth or zero gap', () => {
    const innerWidthDescriptor = Object.getOwnPropertyDescriptor(window, 'innerWidth');
    const clientWidthDescriptor = Object.getOwnPropertyDescriptor(
      document.documentElement,
      'clientWidth',
    );

    let mockInnerWidth = 1024;
    let mockClientWidth = 1009;

    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      get: () => mockInnerWidth,
    });
    Object.defineProperty(document.documentElement, 'clientWidth', {
      configurable: true,
      get: () => mockClientWidth,
    });

    try {
      document.body.style.paddingRight = '12px';

      const { rerender } = render(
        <Modal isOpen labelledBy="modal-title" onClose={() => {}}>
          <h2 id="modal-title">សាកល្បង</h2>
        </Modal>,
      );

      expect(document.body.style.paddingRight).toBe('27px');

      rerender(
        <Modal isOpen={false} labelledBy="modal-title" onClose={() => {}}>
          <h2 id="modal-title">សាកល្បង</h2>
        </Modal>,
      );
      expect(document.body.style.paddingRight).toBe('12px');

      // Zero clientWidth (unmeasured jsdom/headless layout) must not add full innerWidth padding
      mockClientWidth = 0;
      rerender(
        <Modal isOpen labelledBy="modal-title" onClose={() => {}}>
          <h2 id="modal-title">សាកល្បង</h2>
        </Modal>,
      );
      expect(document.body.style.paddingRight).toBe('12px');

      rerender(
        <Modal isOpen={false} labelledBy="modal-title" onClose={() => {}}>
          <h2 id="modal-title">សាកល្បង</h2>
        </Modal>,
      );

      // Zero scrollbar gap leaves paddingRight untouched
      mockInnerWidth = 375;
      mockClientWidth = 375;
      rerender(
        <Modal isOpen labelledBy="modal-title" onClose={() => {}}>
          <h2 id="modal-title">សាកល្បង</h2>
        </Modal>,
      );
      expect(document.body.style.paddingRight).toBe('12px');
    } finally {
      if (innerWidthDescriptor) {
        Object.defineProperty(window, 'innerWidth', innerWidthDescriptor);
      }
      if (clientWidthDescriptor) {
        Object.defineProperty(document.documentElement, 'clientWidth', clientWidthDescriptor);
      } else {
        delete (document.documentElement as { clientWidth?: number }).clientWidth;
      }
    }
  });

  it('prevents backdrop and boundary touch scroll-chaining while allowing inner dialog, textarea, horizontal, and multi-touch gestures', () => {
    render(
      <Modal isOpen labelledBy="modal-title" onClose={() => {}}>
        <h2 id="modal-title">កន្ត្រក</h2>
        <p>អត្ថបទ</p>
        <textarea aria-label="កំណត់សម្គាល់" />
        <pre>សារសង្ខេបវែង</pre>
      </Modal>,
    );

    const dialog = screen.getByRole('dialog');
    const backdrop = dialog.parentElement as HTMLElement;
    const paragraph = screen.getByText('អត្ថបទ');
    const textarea = screen.getByLabelText('កំណត់សម្គាល់');
    const pre = screen.getByText('សារសង្ខេបវែង');

    // 1. Backdrop drag outside dialog is always prevented (even without prior touchstart)
    expect(dispatchTouch(backdrop, 'touchmove', [{ clientX: 50, clientY: 120 }])).toBe(false);
    dispatchTouch(backdrop, 'touchstart', [{ clientX: 50, clientY: 120 }]);
    expect(dispatchTouch(backdrop, 'touchmove', [{ clientX: 50, clientY: 90 }])).toBe(false);
    expect(dispatchTouch(backdrop, 'touchmove', [{ clientX: 100, clientY: 90 }])).toBe(false);

    // 2. Multi-touch pinch on backdrop or dialog is never blocked
    expect(
      dispatchTouch(backdrop, 'touchmove', [
        { clientX: 40, clientY: 100 },
        { clientX: 80, clientY: 140 },
      ]),
    ).toBe(true);

    // 3. Non-scrollable dialog prevents vertical touch drag
    mockScrollMetrics(dialog, { clientHeight: 500, scrollHeight: 500, scrollTop: 0 });
    dispatchTouch(paragraph, 'touchstart', [{ clientX: 50, clientY: 200 }]);
    expect(dispatchTouch(paragraph, 'touchmove', [{ clientX: 50, clientY: 160 }])).toBe(false);

    // 4. Scrollable dialog prevents overscroll past top/bottom, allows mid-scroll
    mockScrollMetrics(dialog, { clientHeight: 500, scrollHeight: 900, scrollTop: 0 });
    dispatchTouch(paragraph, 'touchstart', [{ clientX: 50, clientY: 200 }]);
    // At top dragging down (deltaY > 0) -> blocked
    expect(dispatchTouch(paragraph, 'touchmove', [{ clientX: 50, clientY: 230 }])).toBe(false);
    // At top dragging up (deltaY < 0) -> allowed
    expect(dispatchTouch(paragraph, 'touchmove', [{ clientX: 50, clientY: 190 }])).toBe(true);

    // Mid-scroll allows both up and down
    dialog.scrollTop = 150;
    dispatchTouch(paragraph, 'touchstart', [{ clientX: 50, clientY: 200 }]);
    expect(dispatchTouch(paragraph, 'touchmove', [{ clientX: 50, clientY: 230 }])).toBe(true);
    expect(dispatchTouch(paragraph, 'touchmove', [{ clientX: 50, clientY: 200 }])).toBe(true);

    // At bottom dragging up (deltaY < 0) -> blocked; dragging down (deltaY > 0) -> allowed
    dialog.scrollTop = 400;
    dispatchTouch(paragraph, 'touchstart', [{ clientX: 50, clientY: 200 }]);
    expect(dispatchTouch(paragraph, 'touchmove', [{ clientX: 50, clientY: 160 }])).toBe(false);
    expect(dispatchTouch(paragraph, 'touchmove', [{ clientX: 50, clientY: 190 }])).toBe(true);

    // 5. Horizontal swipe inside dialog is allowed even when dialog is at vertical boundary
    dialog.scrollTop = 0;
    dispatchTouch(pre, 'touchstart', [{ clientX: 100, clientY: 200 }]);
    expect(dispatchTouch(pre, 'touchmove', [{ clientX: 60, clientY: 205 }])).toBe(true);

    // 6. Nested <textarea> scroll + boundary behavior
    textarea.style.overflowY = 'auto';
    mockScrollMetrics(textarea, { clientHeight: 80, scrollHeight: 200, scrollTop: 40 });
    dialog.scrollTop = 400;
    dispatchTouch(textarea, 'touchstart', [{ clientX: 50, clientY: 200 }]);
    expect(dispatchTouch(textarea, 'touchmove', [{ clientX: 50, clientY: 180 }])).toBe(true);
    expect(dispatchTouch(textarea, 'touchmove', [{ clientX: 50, clientY: 205 }])).toBe(true);

    // At textarea bottom AND dialog bottom -> blocked on upward drag
    textarea.scrollTop = 120;
    dispatchTouch(textarea, 'touchstart', [{ clientX: 50, clientY: 200 }]);
    expect(dispatchTouch(textarea, 'touchmove', [{ clientX: 50, clientY: 170 }])).toBe(false);

    // At textarea bottom while outer dialog can still scroll down -> allowed
    dialog.scrollTop = 100;
    dispatchTouch(textarea, 'touchstart', [{ clientX: 50, clientY: 200 }]);
    expect(dispatchTouch(textarea, 'touchmove', [{ clientX: 50, clientY: 170 }])).toBe(true);

    // Multi-touch pinch inside dialog is allowed
    expect(
      dispatchTouch(textarea, 'touchmove', [
        { clientX: 40, clientY: 100 },
        { clientX: 80, clientY: 140 },
      ]),
    ).toBe(true);
  });

  it('keeps focus inside dialog inputs across parent onClose re-renders and preserves Escape, Tab trap, and backdrop click', async () => {
    const user = userEvent.setup();
    const onCloseLatest = vi.fn();

    function ParentHarness() {
      const [text, setText] = useState('');
      const [isOpen, setIsOpen] = useState(true);

      return (
        <Modal
          isOpen={isOpen}
          labelledBy="modal-title"
          onClose={() => {
            onCloseLatest(text);
            setIsOpen(false);
          }}
        >
          <h2 id="modal-title">បំពេញព័ត៌មាន</h2>
          <input
            aria-label="ឈ្មោះ"
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
          <button type="button">ប៊ូតុងចុងក្រោយ</button>
        </Modal>
      );
    }

    render(<ParentHarness />);
    const dialog = screen.getByRole('dialog');
    const closeBtn = screen.getByRole('button', { name: 'បិទផ្ទាំងព័ត៌មាន' });
    const input = screen.getByLabelText('ឈ្មោះ');
    const lastBtn = screen.getByRole('button', { name: 'ប៊ូតុងចុងក្រោយ' });

    expect(closeBtn).toHaveFocus();

    // Typing triggers parent re-renders with new inline onClose callback; focus must stay on input
    await user.click(input);
    await user.type(input, 'សុខ');
    expect(input).toHaveValue('សុខ');
    expect(input).toHaveFocus();
    expect(document.documentElement.style.overflow).toBe('hidden');
    expect(document.body.style.overflow).toBe('clip');

    // Tab trap forward & backward
    await user.tab();
    expect(lastBtn).toHaveFocus();
    await user.tab();
    expect(closeBtn).toHaveFocus();
    await user.tab({ shift: true });
    expect(lastBtn).toHaveFocus();

    // Clicking inside dialog does not close it
    fireEvent.click(dialog);
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    // Escape uses latest onCloseRef closure and unlocks styles
    await user.keyboard('{Escape}');
    expect(onCloseLatest).toHaveBeenCalledWith('សុខ');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.documentElement.style.overflow).toBe('');
    expect(document.body.style.overflow).toBe('');
  });

  it('closes on backdrop click without closing on inner element clicks', () => {
    const onClose = vi.fn();
    render(
      <Modal isOpen labelledBy="modal-title" onClose={onClose}>
        <h2 id="modal-title">ចំណងជើង</h2>
      </Modal>,
    );

    const dialog = screen.getByRole('dialog');
    const backdrop = dialog.parentElement as HTMLElement;

    fireEvent.click(screen.getByRole('heading', { name: 'ចំណងជើង' }));
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.click(backdrop);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('applies size classes for md, lg, and book', () => {
    const { rerender } = render(
      <Modal isOpen labelledBy="modal-title" onClose={() => {}}>
        <h2 id="modal-title">ចំណងជើង</h2>
      </Modal>,
    );
    expect(screen.getByRole('dialog')).toHaveClass(styles.dialog, styles.dialogMd);

    rerender(
      <Modal isOpen size="lg" labelledBy="modal-title" onClose={() => {}}>
        <h2 id="modal-title">ចំណងជើង</h2>
      </Modal>,
    );
    expect(screen.getByRole('dialog')).toHaveClass(styles.dialog, styles.dialogLg);

    rerender(
      <Modal isOpen size="book" labelledBy="modal-title" onClose={() => {}}>
        <h2 id="modal-title">ចំណងជើង</h2>
      </Modal>,
    );
    const bookDialog = screen.getByRole('dialog');
    expect(bookDialog).toHaveClass(styles.dialog, styles.dialogBook);
    expect(bookDialog).not.toHaveClass(styles.dialogMd, styles.dialogLg);
  });

  it('allows nested overflowing child touch scrolling inside size="book" via findScrollableAncestor while blocking backdrop and boundary scroll leak', () => {
    render(
      <Modal isOpen size="book" labelledBy="book-modal-title" onClose={() => {}}>
        <div data-testid="book-shell" style={{ overflowY: 'hidden' }}>
          <nav>ជំពូកសៀវភៅ</nav>
          <div data-testid="book-stage" style={{ overflowY: 'auto' }}>
            <h2 id="book-modal-title">សៀវភៅមុខម្ហូប</h2>
            <p>ទំព័រមុខម្ហូប</p>
          </div>
        </div>
      </Modal>,
    );

    const dialog = screen.getByRole('dialog');
    const backdrop = dialog.parentElement as HTMLElement;
    const bookShell = screen.getByTestId('book-shell');
    const chapterNav = screen.getByText('ជំពូកសៀវភៅ');
    const bookStage = screen.getByTestId('book-stage');
    const paragraph = screen.getByText('ទំព័រមុខម្ហូប');

    dialog.style.overflowY = 'hidden';
    mockScrollMetrics(dialog, { clientHeight: 700, scrollHeight: 700, scrollTop: 0 });
    mockScrollMetrics(bookShell, { clientHeight: 640, scrollHeight: 640, scrollTop: 0 });
    mockScrollMetrics(bookStage, { clientHeight: 480, scrollHeight: 960, scrollTop: 0 });

    // Backdrop & non-scrollable header/chapter regions never allow vertical touch scroll
    dispatchTouch(backdrop, 'touchstart', [{ clientX: 50, clientY: 120 }]);
    expect(dispatchTouch(backdrop, 'touchmove', [{ clientX: 50, clientY: 80 }])).toBe(false);

    dispatchTouch(chapterNav, 'touchstart', [{ clientX: 50, clientY: 120 }]);
    expect(dispatchTouch(chapterNav, 'touchmove', [{ clientX: 50, clientY: 80 }])).toBe(false);

    // Sticky mode: .pageStage handles vertical touch scroll while blocking top/bottom boundary leaks
    dispatchTouch(paragraph, 'touchstart', [{ clientX: 50, clientY: 200 }]);
    expect(dispatchTouch(paragraph, 'touchmove', [{ clientX: 50, clientY: 230 }])).toBe(false);
    expect(dispatchTouch(paragraph, 'touchmove', [{ clientX: 50, clientY: 160 }])).toBe(true);

    bookStage.scrollTop = 180;
    dispatchTouch(paragraph, 'touchstart', [{ clientX: 50, clientY: 200 }]);
    expect(dispatchTouch(paragraph, 'touchmove', [{ clientX: 50, clientY: 230 }])).toBe(true);
    expect(dispatchTouch(paragraph, 'touchmove', [{ clientX: 50, clientY: 170 }])).toBe(true);

    bookStage.scrollTop = 480;
    dispatchTouch(paragraph, 'touchstart', [{ clientX: 50, clientY: 200 }]);
    expect(dispatchTouch(paragraph, 'touchmove', [{ clientX: 50, clientY: 160 }])).toBe(false);
    expect(dispatchTouch(paragraph, 'touchmove', [{ clientX: 50, clientY: 230 }])).toBe(true);

    // Horizontal swipe inside bookStage at boundary stays allowed
    bookStage.scrollTop = 0;
    dispatchTouch(paragraph, 'touchstart', [{ clientX: 120, clientY: 200 }]);
    expect(dispatchTouch(paragraph, 'touchmove', [{ clientX: 70, clientY: 204 }])).toBe(true);

    // Short/zoomed mode: bookShell scrolls while pageStage has overflowY visible
    bookShell.style.overflowY = 'auto';
    bookStage.style.overflowY = 'visible';
    mockScrollMetrics(bookStage, { clientHeight: 480, scrollHeight: 480, scrollTop: 0 });
    mockScrollMetrics(bookShell, { clientHeight: 240, scrollHeight: 520, scrollTop: 0 });

    dispatchTouch(paragraph, 'touchstart', [{ clientX: 50, clientY: 200 }]);
    expect(dispatchTouch(paragraph, 'touchmove', [{ clientX: 50, clientY: 230 }])).toBe(false);
    expect(dispatchTouch(paragraph, 'touchmove', [{ clientX: 50, clientY: 170 }])).toBe(true);

    bookShell.scrollTop = 280;
    dispatchTouch(paragraph, 'touchstart', [{ clientX: 50, clientY: 200 }]);
    expect(dispatchTouch(paragraph, 'touchmove', [{ clientX: 50, clientY: 160 }])).toBe(false);
    expect(dispatchTouch(paragraph, 'touchmove', [{ clientX: 50, clientY: 230 }])).toBe(true);
  });
});
