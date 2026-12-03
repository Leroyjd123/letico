/**
 * ChapterGrid.tsx
 *
 * Tiles for exactly the chapters in the day's reading, grouped under each
 * book's name (an h3 under the screen's "chapters" h2). Groups flow side by
 * side, so a day that crosses a book boundary ("deuteronomy 33–34, joshua 1")
 * stays on one row instead of leaving each book a mostly empty row.
 */
import type { CSSProperties } from 'react';
import { ChapterTile, type ReadState } from './ChapterTile';

export interface ChapterGridItem {
  chapterId: number;
  chapterNumber: number;
  book: string;
  bookName: string;
  readState: ReadState;
  versesRead: number;
  totalVerses: number;
}

interface ChapterGridProps {
  chapters: ChapterGridItem[];
  onTap: (item: ChapterGridItem) => void;
  onLongPress: (item: ChapterGridItem) => void;
}

const TILE_SIZE = '4.5rem';

const groupTilesStyle: CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  gap: 'var(--space-2)',
};

const bookHeadingStyle: CSSProperties = {
  fontFamily: 'var(--font-headline)',
  fontSize: '0.875rem',
  fontWeight: 600,
  color: 'var(--color-text-secondary)',
  margin: '0 0 var(--space-2)',
};

export function ChapterGrid({ chapters, onTap, onLongPress }: ChapterGridProps) {
  const groups: Array<{ book: string; bookName: string; items: ChapterGridItem[] }> = [];
  for (const c of chapters) {
    const last = groups[groups.length - 1];
    if (last && last.book === c.book) last.items.push(c);
    else groups.push({ book: c.book, bookName: c.bookName, items: [c] });
  }

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', columnGap: 'var(--space-6)', rowGap: 'var(--space-5)' }}>
      {groups.map((g) => (
        <div key={g.book} role="group" aria-label={`${g.bookName.toLowerCase()} chapters in this reading`} style={{ maxWidth: '100%' }}>
          <h3 style={bookHeadingStyle}>{g.bookName.toLowerCase()}</h3>
          <div style={groupTilesStyle}>
            {g.items.map((item) => (
              <div key={item.chapterId} style={{ width: TILE_SIZE }}>
                <ChapterTile
                  chapterNumber={item.chapterNumber}
                  label={`${item.bookName.toLowerCase()} ${item.chapterNumber}`}
                  readState={item.readState}
                  versesRead={item.versesRead}
                  totalVerses={item.totalVerses}
                  onTap={() => onTap(item)}
                  onLongPress={() => onLongPress(item)}
                />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
