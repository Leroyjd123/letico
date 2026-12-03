'use client';

import { act, fireEvent, render, screen } from '@testing-library/react';
import { VerseSelectorModal } from '../components/modals/VerseSelectorModal';

describe('VerseSelectorModal', () => {
  const baseProps = {
    isOpen: true,
    chapterName: 'Genesis 1',
    totalVerses: 31,
    readVerseNumbers: new Set<number>([1, 2, 3]),
    onMarkFull: jest.fn(),
    onSaveRange: jest.fn(),
    onClose: jest.fn(),
    onExited: jest.fn(),
  };

  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
  });

  afterEach(() => {
    act(() => {
      jest.runOnlyPendingTimers();
    });
    jest.useRealTimers();
  });

  it('stops the page scrolling while open and gives focus back to the opener on close', () => {
    const opener = document.createElement('button');
    document.body.appendChild(opener);
    opener.focus();

    const { rerender } = render(<VerseSelectorModal {...baseProps} />);
    expect(document.body.style.overflow).toBe('hidden');

    rerender(<VerseSelectorModal {...baseProps} isOpen={false} />);
    expect(document.body.style.overflow).toBe('');
    expect(document.activeElement).toBe(opener);
    opener.remove();
  });

  it('closes when Escape is pressed', () => {
    render(<VerseSelectorModal {...baseProps} />);

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(baseProps.onClose).toHaveBeenCalledTimes(1);
  });

  it('saves nothing until a verse is tapped', () => {
    render(<VerseSelectorModal {...baseProps} />);

    expect(screen.getByRole('button', { name: 'mark verses read' })).toBeDisabled();
    expect(screen.getByText('tap the first verse you read, then the last')).toBeInTheDocument();
  });

  it('marks the verses between the first and last tap, in either order', () => {
    render(<VerseSelectorModal {...baseProps} />);

    fireEvent.click(screen.getByRole('button', { name: 'verse 9' }));
    fireEvent.click(screen.getByRole('button', { name: 'verse 5' }));

    expect(screen.getByRole('button', { name: 'verse 7' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'verse 10' })).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(screen.getByRole('button', { name: 'mark 5 verses read' }));

    expect(baseProps.onSaveRange).toHaveBeenCalledWith(5, 9);
    expect(baseProps.onClose).not.toHaveBeenCalled();
  });

  it('counts only verses not read yet, and a third tap starts again', () => {
    render(<VerseSelectorModal {...baseProps} />);

    fireEvent.click(screen.getByRole('button', { name: 'verse 2, read' }));
    fireEvent.click(screen.getByRole('button', { name: 'verse 5' }));
    expect(screen.getByRole('button', { name: 'mark 2 verses read' })).toBeEnabled();

    fireEvent.click(screen.getByRole('button', { name: 'verse 12' }));
    fireEvent.click(screen.getByRole('button', { name: 'mark 1 verse read' }));

    expect(baseProps.onSaveRange).toHaveBeenCalledWith(12, 12);
  });

  it('marks the whole chapter', () => {
    render(<VerseSelectorModal {...baseProps} />);

    fireEvent.click(screen.getByRole('button', { name: 'whole chapter' }));

    expect(baseProps.onMarkFull).toHaveBeenCalledTimes(1);
  });

  it("moves to the day's next chapter and starts a fresh selection", () => {
    const onSelect = jest.fn();
    const { rerender } = render(
      <VerseSelectorModal {...baseProps} nextChapter={{ name: 'Genesis 2', onSelect }} />,
    );

    expect(screen.getByRole('button', { name: 'no previous chapter' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'verse 5' }));
    fireEvent.click(screen.getByRole('button', { name: 'next chapter, Genesis 2' }));
    expect(onSelect).toHaveBeenCalledTimes(1);

    rerender(<VerseSelectorModal {...baseProps} chapterName="Genesis 2" totalVerses={25} />);
    expect(screen.getByRole('button', { name: 'verse 5' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('keeps the verses to one tab stop and moves between them with the arrow keys', () => {
    render(<VerseSelectorModal {...baseProps} />);

    const verses = screen.getAllByRole('button', { name: /^verse \d+/ });
    expect(verses.filter((v) => v.tabIndex === 0)).toHaveLength(1);
    // starts at the first unread verse
    const first = screen.getByRole('button', { name: 'verse 4' });
    expect(first.tabIndex).toBe(0);

    first.focus();
    fireEvent.keyDown(first, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'verse 5' }));
    fireEvent.keyDown(document.activeElement!, { key: 'End' });
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'verse 31' }));
  });

  it('keeps the dialog mounted through the exit transition and then notifies onExited', () => {
    const { rerender } = render(<VerseSelectorModal {...baseProps} />);

    act(() => {
      jest.advanceTimersByTime(50);
    });

    expect(screen.getByRole('dialog')).toBeInTheDocument();

    rerender(<VerseSelectorModal {...baseProps} isOpen={false} />);

    expect(screen.getByRole('dialog')).toBeInTheDocument();

    act(() => {
      jest.advanceTimersByTime(199);
    });

    expect(baseProps.onExited).not.toHaveBeenCalled();

    act(() => {
      jest.advanceTimersByTime(1);
    });

    expect(baseProps.onExited).toHaveBeenCalledTimes(1);
  });
});
