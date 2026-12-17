import React from 'react';
import Ionicons from 'react-native-vector-icons/Ionicons';
import type { StyleProp, TextStyle } from 'react-native';
import glyphMap from 'react-native-vector-icons/glyphmaps/Ionicons.json';

export type IoniconName = keyof typeof glyphMap;

export interface IconProps {
  name: IoniconName;
  size?: number;
  color: string;
  style?: StyleProp<TextStyle>;
}

export function Icon({ name, size = 20, color, style }: IconProps) {
  return <Ionicons name={name} size={size} color={color} style={style} />;
}
