/**
 * react-native-vector-icons v10 does not ship TypeScript declarations for its
 * per-family entry points. We only use Ionicons, so a small, accurate
 * declaration is enough and keeps the icon component fully typed.
 */
declare module 'react-native-vector-icons/Ionicons' {
  import type { ComponentType } from 'react';
  import type { TextProps } from 'react-native';

  export interface IoniconsProps extends TextProps {
    name: string;
    size?: number;
    color?: string;
  }

  const Ionicons: ComponentType<IoniconsProps>;
  export default Ionicons;
}
