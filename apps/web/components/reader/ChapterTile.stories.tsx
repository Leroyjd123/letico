import type { Meta, StoryObj } from '@storybook/react';
import { ChapterTile } from './ChapterTile';

const meta: Meta<typeof ChapterTile> = {
  title: 'Reader/ChapterTile',
  component: ChapterTile,
  args: { chapterNumber: 12, onTap: () => {}, onLongPress: () => {} },
  decorators: [(Story) => <div style={{ width: 80, height: 80 }}><Story /></div>],
};
export default meta;
type Story = StoryObj<typeof ChapterTile>;

export const Read: Story = { args: { readState: 'read' } };
export const Partial: Story = { args: { readState: 'partial', versesRead: 9, totalVerses: 18 } };
export const MostlyRead: Story = { args: { readState: 'partial', versesRead: 27, totalVerses: 31 } };
export const Unread: Story = { args: { readState: 'unread' } };
