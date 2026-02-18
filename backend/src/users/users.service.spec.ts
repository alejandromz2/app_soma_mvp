import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';
import { UsersService } from './users.service';
import { UserStatus } from '../common/enums/user-status.enum';
import { DocumentTypeEnum } from '../common/enums/document-type.enum';

describe('UsersService', () => {
  let service: UsersService;
  let repo: Repository<User>;

  const mockUser: User = {
    id: 'uuid-1',
    email: 'test@example.com',
    passwordHash: 'hash',
    firstName: 'Test',
    lastName: 'User',
    phone: null,
    documentType: DocumentTypeEnum.DNI,
    documentNumber: '12345678',
    birthDate: null,
    nationality: null,
    address: null,
    avatarUrl: null,
    preferences: {},
    metadata: {},
    status: UserStatus.ACTIVE,
    createdAt: new Date(),
    updatedAt: new Date(),
    memberships: [],
    documents: [],
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: getRepositoryToken(User),
          useValue: {
            findOne: jest.fn(),
            save: jest.fn(),
          },
        },
      ],
    }).compile();
    service = module.get<UsersService>(UsersService);
    repo = module.get<Repository<User>>(getRepositoryToken(User));
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('findById should return user', async () => {
    jest.spyOn(repo, 'findOne').mockResolvedValue(mockUser);
    const result = await service.findById('uuid-1');
    expect(result).toEqual(mockUser);
  });

  it('findById should throw NotFoundException when not found', async () => {
    jest.spyOn(repo, 'findOne').mockResolvedValue(null);
    await expect(service.findById('unknown')).rejects.toThrow(NotFoundException);
  });
});
