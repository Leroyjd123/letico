import type { Metadata } from 'next';
import { JourneyPageClient } from './JourneyPageClient';

export const metadata: Metadata = {
  title: 'journey · lectio',
  description: 'your reading history at a glance',
};

export default function JourneyPage() {
  return (
    <main>
      <JourneyPageClient />
    </main>
  );
}
