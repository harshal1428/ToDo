import ReactNativeHapticFeedback from 'react-native-haptic-feedback';

const options = {
  enableVibrateFallback: true,
  ignoreAndroidSystemSettings: false,
};

function fire(
  type:
    | 'selection'
    | 'impactLight'
    | 'impactMedium'
    | 'notificationSuccess'
    | 'notificationWarning',
) {
  try {
    ReactNativeHapticFeedback.trigger(type, options);
  } catch {
    // Haptics are a nice-to-have; never let them break an interaction.
  }
}

export const haptics = {
  selection: () => fire('selection'),
  tap: () => fire('impactLight'),
  toggle: () => fire('impactMedium'),
  success: () => fire('notificationSuccess'),
  warning: () => fire('notificationWarning'),
};
