import { Injectable, Logger } from '@nestjs/common';
import type { Expo as ExpoType, ExpoPushMessage } from 'expo-server-sdk';

// expo-server-sdk is ESM-only; TypeScript would downlevel a static `import()`
// back into `require()` under module: "commonjs", which fails at runtime.
// Routing through `Function` keeps it a genuine dynamic import.
const importExpoServerSdk = new Function(
  'return import("expo-server-sdk")',
) as () => Promise<typeof import('expo-server-sdk')>;

@Injectable()
export class PushService {
  private readonly logger = new Logger(PushService.name);
  private expoModulePromise: Promise<{ Expo: typeof ExpoType; instance: ExpoType }> | null = null;

  private getExpo(): Promise<{ Expo: typeof ExpoType; instance: ExpoType }> {
    if (!this.expoModulePromise) {
      this.expoModulePromise = importExpoServerSdk().then(({ Expo }) => ({
        Expo,
        instance: new Expo(),
      }));
    }
    return this.expoModulePromise;
  }

  async sendToTokens(
    tokens: string[],
    title: string,
    body: string,
    data?: Record<string, unknown>,
  ): Promise<void> {
    const { Expo, instance } = await this.getExpo();

    const validTokens = [...new Set(tokens)].filter((token) => Expo.isExpoPushToken(token));
    if (!validTokens.length) {
      return;
    }

    const messages: ExpoPushMessage[] = validTokens.map((to) => ({
      to,
      title,
      body,
      data,
      sound: 'default',
    }));

    const chunks = instance.chunkPushNotifications(messages);

    for (const chunk of chunks) {
      try {
        const tickets = await instance.sendPushNotificationsAsync(chunk);
        tickets.forEach((ticket) => {
          if (ticket.status === 'error') {
            this.logger.warn(`Push notification error: ${ticket.message}`);
          }
        });
      } catch (error) {
        this.logger.error(`Failed to send push notifications: ${(error as Error).message}`);
      }
    }
  }
}
