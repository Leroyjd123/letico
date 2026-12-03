'use client';
/**
 * VerseSelectorModal.tsx
 *
 * Picks the verses of one chapter that were read. Every verse is a button:
 * tap the first verse read, then the last; a third tap starts again. Verses
 * already read are filled in. "whole chapter" marks the rest of the chapter.
 * Close (or Escape, or a tap outside) leaves without changing anything.
 * When the day has more than one chapter, the arrows next to the title move
 * between them without closing the picker.
 *
 * Keyboard: the verses are one tab stop; the arrow keys, Home and End move
 * between them, Enter or Space picks one. Escape closes.
 *
 * A sheet from the bottom on phones, a centred dialog on wider screens (the
 * layout and the enter/exit motion live in globals.css). While open the page
 * behind doesn't scroll; on close, focus goes back to whatever opened it.
 */
import {
  useState,
  useEffect,
  useRef,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
} from 'react';
import { Button } from '../ui/Button';

interface ChapterLink {
  name: string;
  onSelect: () => void;
}

interface VerseSelectorModalProps {
  isOpen: boolean;
  chapterName: string;
  totalVerses: number;
  readVerseNumbers: Set<number>; // 1-based verse numbers already read
  /** False while the chapter's verses are still loading — actions disabled */
  isReady?: boolean;
  /** The day's chapter before / after this one, when there is one */
  previousChapter?: ChapterLink | undefined;
  nextChapter?: ChapterLink | undefined;
  onMarkFull: () => void;
  onSaveRange: (startVerse: number, endVerse: number) => void;
  onClose: () => void;
  onExited: () => void;
}

const EXIT_TRANSITION_MS = 200;

const FOCUSABLE =
  'button:not([disabled]):not([tabindex="-1"]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function VerseSelectorModal({
  isOpen,
  chapterName,
  totalVerses,
  readVerseNumbers,
  isReady = true,
  previousChapter,
  nextChapter,
  onMarkFull,
  onSaveRange,
  onClose,
  onExited,
}: VerseSelectorModalProps) {
  // The first verse tapped, and the last (null until the second tap).
  const [anchor, setAnchor] = useState<number | null>(null);
  const [end, setEnd] = useState<number | null>(null);
  const [focusVerse, setFocusVerse] = useState(1);
  const [shouldRender, setShouldRender] = useState(isOpen);
  const [visible, setVisible] = useState(false);
  const overlayRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  const firstUnread = firstUnreadVerse(totalVerses, readVerseNumbers);

  // Escape key to close
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [isOpen, onClose]);

  // Lock the page scroll while open; give focus back to the opener on close.
  useEffect(() => {
    if (!isOpen) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
      if (opener?.isConnected) opener.focus();
    };
  }, [isOpen]);

  // Show / hide, and focus the sheet so screen readers announce the dialog.
  useEffect(() => {
    let focusTimeout: ReturnType<typeof setTimeout> | null = null;

    if (isOpen) {
      setShouldRender(true);
      setVisible(true);
      focusTimeout = setTimeout(() => sheetRef.current?.focus(), 50);
    } else {
      setVisible(false);
    }

    return () => {
      if (focusTimeout !== null) clearTimeout(focusTimeout);
    };
  }, [isOpen]);

  // A fresh selection for each chapter, starting at its first unread verse.
  useEffect(() => {
    if (!isOpen) return;
    setAnchor(null);
    setEnd(null);
    setFocusVerse(firstUnread);
    const t = setTimeout(() => {
      gridRef.current
        ?.querySelector<HTMLElement>(`[data-verse="${firstUnread}"]`)
        ?.scrollIntoView?.({ block: 'nearest' });
    }, 60);
    return () => clearTimeout(t);
    // Only when the chapter changes or the picker opens, not on every read.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, chapterName]);

  useEffect(() => {
    if (isOpen) return;
    if (!shouldRender) return;

    const timeout = setTimeout(() => {
      setShouldRender(false);
      onExited();
    }, EXIT_TRANSITION_MS);

    return () => clearTimeout(timeout);
  }, [isOpen, shouldRender, onExited]);

  function handleSheetKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key !== 'Tab') return;
    const focusable = sheetRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE);
    if (!focusable || focusable.length === 0) return;
    const first = focusable[0]!;
    const last = focusable[focusable.length - 1]!;
    if (e.shiftKey) {
      if (document.activeElement === first || document.activeElement === sheetRef.current) {
        e.preventDefault();
        last.focus();
      }
    } else if (document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  function moveFocus(verse: number) {
    const v = Math.min(Math.max(verse, 1), totalVerses);
    setFocusVerse(v);
    gridRef.current?.querySelector<HTMLElement>(`[data-verse="${v}"]`)?.focus();
  }

  function handleGridKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const columns = gridColumns(gridRef.current);
    const moves: Record<string, number> = {
      ArrowRight: focusVerse + 1,
      ArrowLeft: focusVerse - 1,
      ArrowDown: focusVerse + columns,
      ArrowUp: focusVerse - columns,
      Home: 1,
      End: totalVerses,
    };
    const target = moves[e.key];
    if (target === undefined) return;
    e.preventDefault();
    moveFocus(target);
  }

  function pickVerse(verse: number) {
    setFocusVerse(verse);
    if (anchor === null || end !== null) {
      setAnchor(verse);
      setEnd(null);
    } else {
      setEnd(verse);
    }
  }

  function handleOverlayClick(e: MouseEvent<HTMLDivElement>) {
    if (e.target === overlayRef.current) onClose();
  }

  if (!shouldRender) return null;

  const from = anchor === null ? null : Math.min(anchor, end ?? anchor);
  const to = anchor === null ? null : Math.max(anchor, end ?? anchor);
  let newVerses = 0;
  if (from !== null && to !== null) {
    for (let v = from; v <= to; v++) if (!readVerseNumbers.has(v)) newVerses++;
  }
  const allRead = readVerseNumbers.size >= totalVerses;

  const instruction =
    from === null
      ? allRead
        ? 'every verse here is read'
        : 'tap the first verse you read, then the last'
      : end === null
        ? `verse ${from} · now tap the last verse you read`
        : `verses ${from}–${to} · tap a verse to start again`;

  const saveLabel =
    from === null
      ? 'mark verses read'
      : newVerses === 0
        ? 'already read'
        : `mark ${newVerses} ${newVerses === 1 ? 'verse' : 'verses'} read`;

  return (
    <div
      ref={overlayRef}
      onClick={handleOverlayClick}
      role="dialog"
      aria-modal="true"
      aria-labelledby="verse-selector-heading"
      aria-describedby="verse-selector-instruction"
      className="verse-selector-overlay"
      data-visible={visible}
    >
      <div
        ref={sheetRef}
        tabIndex={-1}
        onKeyDown={handleSheetKeyDown}
        className="verse-selector-sheet"
        style={sheetStyle}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
          <h2 id="verse-selector-heading" style={headingStyle}>
            {chapterName}
          </h2>
          {(previousChapter || nextChapter) && (
            <div style={{ display: 'flex', gap: 'var(--space-1)', flexShrink: 0 }}>
              <IconButton
                label={previousChapter ? `previous chapter, ${previousChapter.name}` : 'no previous chapter'}
                disabled={!previousChapter}
                onClick={() => previousChapter?.onSelect()}
                path="M14.5 6 8.5 12l6 6"
              />
              <IconButton
                label={nextChapter ? `next chapter, ${nextChapter.name}` : 'no next chapter'}
                disabled={!nextChapter}
                onClick={() => nextChapter?.onSelect()}
                path="m9.5 6 6 6-6 6"
              />
            </div>
          )}
          <IconButton label="close" disabled={false} onClick={onClose} path="M6.5 6.5l11 11M17.5 6.5l-11 11" plain />
        </div>

        <p id="verse-selector-instruction" aria-live="polite" style={instructionStyle}>
          {instruction}
        </p>

        <div
          ref={gridRef}
          role="group"
          aria-label={`verses of ${chapterName}`}
          onKeyDown={handleGridKeyDown}
          className="verse-selector-grid"
        >
          {Array.from({ length: totalVerses }, (_, i) => {
            const verse = i + 1;
            const isRead = readVerseNumbers.has(verse);
            const isSelected = from !== null && to !== null && verse >= from && verse <= to;
            return (
              <button
                key={verse}
                type="button"
                data-verse={verse}
                tabIndex={verse === focusVerse ? 0 : -1}
                aria-pressed={isSelected}
                aria-label={isRead ? `verse ${verse}, read` : `verse ${verse}`}
                onClick={() => pickVerse(verse)}
                className="verse-selector-verse"
                style={verseStyle(isRead, isSelected, verse === from || verse === to)}
              >
                {verse}
              </button>
            );
          })}
        </div>

        <div className="verse-selector-actions">
          <Button variant="ghost" size="md" onClick={onMarkFull} disabled={!isReady || allRead}>
            whole chapter
          </Button>
          <Button
            variant="primary"
            size="md"
            disabled={!isReady || from === null || to === null || newVerses === 0}
            onClick={() => {
              if (from !== null && to !== null) onSaveRange(from, to);
            }}
          >
            {saveLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

function firstUnreadVerse(total: number, read: Set<number>): number {
  for (let v = 1; v <= total; v++) if (!read.has(v)) return v;
  return 1;
}

/** How many verses sit on one row of the grid (for the up/down arrows). */
function gridColumns(grid: HTMLElement | null): number {
  const buttons = grid?.querySelectorAll<HTMLElement>('[data-verse]');
  if (!buttons || buttons.length === 0) return 1;
  const top = buttons[0]!.offsetTop;
  let n = 0;
  while (n < buttons.length && buttons[n]!.offsetTop === top) n++;
  return Math.max(n, 1);
}

function IconButton({
  label,
  disabled,
  onClick,
  path,
  plain = false,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  path: string;
  /** No outline — for "close", so it doesn't read as a third arrow */
  plain?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={`verse-selector-icon-btn${plain ? ' verse-selector-icon-btn--plain' : ''}`}
    >
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d={path} />
      </svg>
    </button>
  );
}

const sheetStyle: CSSProperties = {
  backgroundColor: 'var(--color-bg-elevated)',
  display: 'flex',
  flexDirection: 'column',
  gap: 'var(--space-4)',
  boxShadow: 'var(--shadow-floating)',
  outline: 'none',
};

const headingStyle: CSSProperties = {
  flex: 1,
  minWidth: 0,
  fontFamily: 'var(--font-headline)',
  fontSize: '1.375rem',
  fontWeight: 700,
  letterSpacing: '-0.015em',
  color: 'var(--color-text-primary)',
  margin: 0,
};

const instructionStyle: CSSProperties = {
  fontFamily: 'var(--font-body)',
  fontSize: '0.9375rem',
  color: 'var(--color-text-secondary)',
  margin: 'calc(-1 * var(--space-2)) 0 0',
  fontVariantNumeric: 'tabular-nums',
};

function verseStyle(isRead: boolean, isSelected: boolean, isEnd: boolean): CSSProperties {
  // Read verses look the same inside a selection: there's nothing to add.
  if (isRead) {
    return {
      backgroundColor: 'var(--color-primary)',
      color: 'var(--color-on-primary)',
      borderColor: 'var(--color-primary)',
    };
  }
  if (isSelected) {
    return {
      backgroundColor: 'var(--color-primary-fixed)',
      color: 'var(--color-primary)',
      borderColor: isEnd ? 'var(--color-primary)' : 'var(--color-primary-fixed)',
      fontWeight: 700,
    };
  }
  return {};
}
