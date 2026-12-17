import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Line, Rect, Text } from 'react-native-svg';
import { useTheme } from '../theme';
import type { WeeklyChartPoint } from '../utils/goals';
import { AppText } from './AppText';
import { Card } from './Card';

interface WeeklyGoalChartProps {
  points: WeeklyChartPoint[];
  threshold: number;
}

const WIDTH = 336;
const HEIGHT = 170;
const PAD = 22;

export function WeeklyGoalChart({ points, threshold }: WeeklyGoalChartProps) {
  const { theme } = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const chartW = WIDTH - PAD * 2;
  const chartH = HEIGHT - PAD * 2;
  const barW = chartW / Math.max(points.length, 1);
  const yFor = (percent: number) => PAD + chartH * (1 - percent / 100);

  return (
    <Card>
      <AppText variant="h3">Last 8 weeks</AppText>
      <AppText variant="caption" tone="secondary" style={styles.subtitle}>
        Weekly task completion · dashed line shows your {threshold}% goal
      </AppText>
      <View style={styles.chartWrap}>
        <Svg width={WIDTH} height={HEIGHT}>
          <Line
            x1={PAD}
            x2={WIDTH - PAD}
            y1={yFor(threshold)}
            y2={yFor(threshold)}
            stroke={theme.colors.warning}
            strokeWidth={1.5}
            strokeDasharray="5 5"
          />
          {points.map((point, index) => {
            const barHeight = Math.max(2, chartH * (point.percent / 100));
            const x = PAD + index * barW + barW * 0.2;
            return (
              <Rect
                key={point.startDate}
                x={x}
                y={PAD + chartH - barHeight}
                width={barW * 0.6}
                height={barHeight}
                rx={4}
                fill={point.percent >= threshold ? theme.colors.success : theme.colors.accent}
              />
            );
          })}
          {points.map((point, index) => (
            <Text
              key={`label-${point.startDate}`}
              x={PAD + index * barW + barW / 2}
              y={HEIGHT - 4}
              fill={theme.colors.textTertiary}
              fontSize={10}
              textAnchor="middle"
            >
              {point.label}
            </Text>
          ))}
        </Svg>
      </View>
    </Card>
  );
}

function createStyles(theme: ReturnType<typeof useTheme>['theme']) {
  return StyleSheet.create({
    subtitle: { marginTop: 2 },
    chartWrap: { alignItems: 'center', marginTop: 8, marginLeft: -theme.spacing.sm },
  });
}
