import { Test, TestingModule } from '@nestjs/testing';
import { PushService } from './push.service';

const mockChunkPushNotifications = jest.fn();
const mockSendPushNotificationsAsync = jest.fn();
const mockIsExpoPushToken = jest.fn();
const MockExpo = jest.fn().mockImplementation(() => ({
  chunkPushNotifications: mockChunkPushNotifications,
  sendPushNotificationsAsync: mockSendPushNotificationsAsync,
}));
(MockExpo as any).isExpoPushToken = mockIsExpoPushToken;

describe('PushService', () => {
  let service: PushService;

  beforeEach(async () => {
    jest.clearAllMocks();
    mockIsExpoPushToken.mockImplementation((token: string) => token.startsWith('ExponentPushToken'));
    mockChunkPushNotifications.mockImplementation((messages: unknown[]) => [messages]);
    mockSendPushNotificationsAsync.mockResolvedValue([{ status: 'ok' }]);

    const module: TestingModule = await Test.createTestingModule({
      providers: [PushService],
    }).compile();

    service = module.get<PushService>(PushService);
    // expo-server-sdk is ESM-only and loaded via real dynamic import at
    // runtime; jest's VM sandbox can't perform that, so stub the loader.
    jest.spyOn(service as any, 'getExpo').mockResolvedValue({
      Expo: MockExpo,
      instance: new MockExpo(),
    });
  });

  it('does nothing when no valid tokens are provided', async () => {
    await service.sendToTokens(['invalid-token'], 'title', 'body');
    expect(mockSendPushNotificationsAsync).not.toHaveBeenCalled();
  });

  it('dedupes tokens before sending', async () => {
    const token = 'ExponentPushToken[abc]';
    await service.sendToTokens([token, token], 'title', 'body');

    expect(mockChunkPushNotifications).toHaveBeenCalledWith([
      expect.objectContaining({ to: token, title: 'title', body: 'body' }),
    ]);
  });

  it('sends notifications to valid tokens', async () => {
    const token = 'ExponentPushToken[abc]';
    await service.sendToTokens([token], 'title', 'body', { type: 'message' });

    expect(mockSendPushNotificationsAsync).toHaveBeenCalled();
  });

  it('logs a warning when a ticket comes back with an error status', async () => {
    mockSendPushNotificationsAsync.mockResolvedValue([{ status: 'error', message: 'DeviceNotRegistered' }]);
    const warnSpy = jest.spyOn((service as any).logger, 'warn').mockImplementation();

    await service.sendToTokens(['ExponentPushToken[abc]'], 'title', 'body');

    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('DeviceNotRegistered'));
  });

  it('logs an error when sending throws', async () => {
    mockSendPushNotificationsAsync.mockRejectedValue(new Error('network down'));
    const errorSpy = jest.spyOn((service as any).logger, 'error').mockImplementation();

    await service.sendToTokens(['ExponentPushToken[abc]'], 'title', 'body');

    expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('network down'));
  });
});
