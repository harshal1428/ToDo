import React from 'react';
import { StyleSheet, View } from 'react-native';
import { EmptyState } from './EmptyState';

export function HistoryListEmpty() {
  return (
    <View style={styles.wrap}>
      <EmptyState
        icon="time-outline"
        title="Nothing in history yet"
        message="Tasks appear here automatically when their period ends. Habit days color in as you complete them."
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginTop: 12,
  },
});
