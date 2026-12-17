/* eslint-env jest */

require('react-native-gesture-handler/jestSetup');

jest.mock('react-native-reanimated', () =>
  require('react-native-reanimated/mock'),
);

jest.mock('react-native-safe-area-context', () =>
  require('react-native-safe-area-context/jest/mock').default,
);

jest.mock('react-native-haptic-feedback', () => ({
  __esModule: true,
  default: {
    trigger: jest.fn(),
    stop: jest.fn(),
    isSupported: () => false,
  },
  trigger: jest.fn(),
}));

jest.mock('@op-engineering/op-sqlite', () => {
  const executeSync = jest.fn(() => ({ rows: [], rowsAffected: 0 }));
  const execute = jest.fn(async () => ({ rows: [], rowsAffected: 0 }));
  const db = {
    executeSync,
    execute,
    executeRaw: jest.fn(async () => ({ rows: [], rowsAffected: 0 })),
    executeRawSync: jest.fn(() => ({ rows: [], rowsAffected: 0 })),
    executeBatch: jest.fn(async () => ({ rowsAffected: 0 })),
    close: jest.fn(),
    transaction: jest.fn(async cb => cb({ execute, commit: jest.fn(), rollback: jest.fn() })),
    attach: jest.fn(),
    detach: jest.fn(),
    loadFile: jest.fn(async () => ({ rowsAffected: 0 })),
    updateHook: jest.fn(),
    commitHook: jest.fn(),
    rollbackHook: jest.fn(),
    loadExtension: jest.fn(),
    getDbPath: jest.fn(() => '/tmp/todo.db'),
    reactiveExecute: jest.fn(() => () => {}),
    sync: jest.fn(),
    prepareStatement: jest.fn(() => ({
      bind: jest.fn(async () => {}),
      bindSync: jest.fn(),
      execute: jest.fn(async () => ({ rows: [], rowsAffected: 0 })),
      executeSync: jest.fn(() => ({ rows: [], rowsAffected: 0 })),
    })),
  };

  return {
    __esModule: true,
    open: jest.fn(() => db),
    openAsync: jest.fn(async () => db),
    isSQLCipher: jest.fn(() => false),
    isLibsql: jest.fn(() => false),
    isIOSEmbedded: jest.fn(() => false),
  };
});

jest.mock('react-native-svg', () => {
  const React = require('react');
  const { View } = require('react-native');
  const Mock = props => React.createElement(View, props, props.children);
  return {
    __esModule: true,
    default: Mock,
    Svg: Mock,
    Circle: Mock,
    G: Mock,
    Path: Mock,
    Rect: Mock,
  };
});

jest.mock('react-native-vector-icons/Ionicons', () => {
  const React = require('react');
  const { Text } = require('react-native');
  const MockIcon = props => React.createElement(Text, null, props.name ?? '');
  return { __esModule: true, default: MockIcon };
});

jest.mock('@dr.pogodin/react-native-fs', () => ({
  CachesDirectoryPath: '/tmp',
  DocumentDirectoryPath: '/tmp',
  TemporaryDirectoryPath: '/tmp',
  pickFile: jest.fn(async () => []),
  readFile: jest.fn(async () => ''),
  writeFile: jest.fn(async () => undefined),
}));

jest.mock('react-native-share', () => ({
  __esModule: true,
  default: { open: jest.fn(async () => ({ success: true })) },
}));
