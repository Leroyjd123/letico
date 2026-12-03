import type { Meta, StoryObj } from '@storybook/react';
import { StatusCard } from './StatusCard';

const meta: Meta<typeof StatusCard> = {
  title: 'Analytics/StatusCard',
  component: StatusCard,
};
export default meta;
type Story = StoryObj<typeof StatusCard>;

export const Ahead: Story = { args: { aheadBehindDays: 3, completionPct: 15 } };
export const Behind: Story = { args: { aheadBehindDays: -2, completionPct: 15 } };
export const OnTrack: Story = { args: { aheadBehindDays: 0, completionPct: 15 } };
export const NoPlan: Story = { args: { aheadBehindDays: null, completionPct: 15 } };
