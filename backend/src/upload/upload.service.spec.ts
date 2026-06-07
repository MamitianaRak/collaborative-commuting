import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { UploadService } from './upload.service';

jest.mock('cloudinary', () => ({
  v2: {
    config: jest.fn(),
    uploader: {
      upload_stream: jest.fn(),
    },
  },
}));

import { v2 as cloudinary } from 'cloudinary';

const mockFile = (mimetype = 'image/jpeg', size = 1024) => ({
  buffer: Buffer.from('fake-image-data'),
  mimetype,
  size,
  originalname: 'photo.jpg',
});

describe('UploadService', () => {
  let service: UploadService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [UploadService],
    }).compile();

    service = module.get<UploadService>(UploadService);
    jest.clearAllMocks();
  });

  describe('uploadProfilePhoto', () => {
    it('should upload a photo and return the URL', async () => {
      const mockUrl = 'https://res.cloudinary.com/test/image/upload/profile.jpg';
      (cloudinary.uploader.upload_stream as jest.Mock).mockImplementation(
        (options, callback) => {
          callback(null, { secure_url: mockUrl });
          return { end: jest.fn() };
        },
      );

      const result = await service.uploadProfilePhoto(mockFile());
      expect(result).toBe(mockUrl);
    });

    it('should throw BadRequestException for invalid mime type', async () => {
      await expect(
        service.uploadProfilePhoto(mockFile('image/gif')),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException for file too large', async () => {
      await expect(
        service.uploadProfilePhoto(mockFile('image/jpeg', 6 * 1024 * 1024)),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when cloudinary fails', async () => {
      (cloudinary.uploader.upload_stream as jest.Mock).mockImplementation(
        (options, callback) => {
          callback(new Error('Cloudinary error'), null);
          return { end: jest.fn() };
        },
      );

      await expect(service.uploadProfilePhoto(mockFile())).rejects.toThrow(
        BadRequestException,
      );
    });
  });
});
