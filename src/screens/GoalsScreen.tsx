import React from 'react';
import { EmptyState } from '../components/EmptyState';
import { Screen } from '../components/Screen';

export function GoalsScreen() {
  return (
    <Screen title="Goals" subtitle="See how consistently you finish">
      <EmptyState
        icon="trophy-outline"
        title="No goals to show yet"
        message="Weekly, monthly and yearly progress will appear as you complete tasks."
      />
    </Screen>
  );
}
