import { Platform } from 'react-native';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import api from '../../../shared/config/api.config';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const getProjectId = (): string | undefined => {
  return Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
};

export const pushNotificationsService = {
  registerForPushNotifications: async (): Promise<string | null> => {
    if (!Device.isDevice) {
      return null;
    }

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'default',
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      return null;
    }

    const projectId = getProjectId();
    if (!projectId) {
      return null;
    }

    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
    return token;
  },

  syncToken: async (): Promise<void> => {
    const token = await pushNotificationsService.registerForPushNotifications();
    if (!token) {
      return;
    }
    await api.post('/notifications/push-token', { token });
  },

  unregisterToken: async (): Promise<void> => {
    const token = await pushNotificationsService.registerForPushNotifications();
    if (!token) {
      return;
    }
    await api.delete('/notifications/push-token', { data: { token } });
  },
};
