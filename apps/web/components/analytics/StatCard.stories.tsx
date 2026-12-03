import type { Meta, StoryObj } from '@storybook/react';
import { StatCard } from './StatCard';

const meta: Meta<typeof StatCard> = {
  title: 'Analytics/StatCard',
  component: StatCard,
  // StatCard sits on StatusCard's green panel and takes its colours from it.
  decorators: [
    (Story) => (
      <div style={{ background: 'var(--color-hero-bg)', padding: 24, width: 120, containerType: 'inline-size' }}>
        <Story />
      </div>
    ),
  ],
};
export default meta;
type Story = StoryObj<typeof StatCard>;

export const Completion: Story = { args: { label: 'of your plan', value: '13%' } };
export const Streak: Story = { args: { label: 'days in a row', value: 7 } };
export const LargeNumber: Story = { args: { label: 'verses read', value: 9842 } };
