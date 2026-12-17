import React from 'react';
import { EmptyState } from '../components/EmptyState';
import { Screen } from '../components/Screen';

export function TasksScreen() {
  return (
    <Screen
      title="Tasks"
      subtitle="Plan for a day, a week, a month or a year"
    >
      <EmptyState
        icon="checkbox-outline"
        title="No tasks yet"
        message="Your tasks will be grouped by period here. Add one when you're ready."
      />
    </Screen>
  );
}
