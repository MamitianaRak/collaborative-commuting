import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { NotificationsService } from './notifications.service';

const mockUserModel = {
  findByIdAndUpdate: jest.fn().mockResolvedValue(true),
};

describe('NotificationsService', () => {
  let service: NotificationsService;

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotificationsService,
        { provide: getModelToken('User'), useValue: mockUserModel },
      ],
    }).compile();

    service = module.get<NotificationsService>(NotificationsService);
  });

  it('registers a push token via $addToSet', async () => {
    const result = await service.registerToken('user-1', 'ExponentPushToken[abc]');

    expect(mockUserModel.findByIdAndUpdate).toHaveBeenCalledWith('user-1', {
      $addToSet: { pushTokens: 'ExponentPushToken[abc]' },
    });
    expect(result).toEqual({ message: 'Push token registered' });
  });

  it('unregisters a push token via $pull', async () => {
    const result = await service.unregisterToken('user-1', 'ExponentPushToken[abc]');

    expect(mockUserModel.findByIdAndUpdate).toHaveBeenCalledWith('user-1', {
      $pull: { pushTokens: 'ExponentPushToken[abc]' },
    });
    expect(result).toEqual({ message: 'Push token unregistered' });
  });
});
