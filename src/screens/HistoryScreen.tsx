import React from 'react';
import { EmptyState } from '../components/EmptyState';
import { Screen } from '../components/Screen';

export function HistoryScreen() {
  return (
    <Screen
      title="History"
      subtitle="Finished periods, kept for the record"
    >
      <EmptyState
        icon="time-outline"
        title="No history yet"
        message="Tasks and habits move here automatically when their period ends."
      />
    </Screen>
  );
}
