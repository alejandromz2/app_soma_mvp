import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from '../users/entities/user.entity';
import { UserStatus } from '../common/enums/user-status.enum';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  private readonly saltRounds = 10;

  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto): Promise<{ user: Partial<User>; access_token: string }> {
    const existing = await this.userRepo.findOne({ where: { email: dto.email.toLowerCase() } });
    if (existing) {
      throw new ConflictException('El email ya está registrado');
    }
    const passwordHash = await bcrypt.hash(dto.password, this.saltRounds);
    const user = this.userRepo.create({
      email: dto.email.toLowerCase(),
      passwordHash,
      firstName: dto.firstName,
      lastName: dto.lastName,
      phone: dto.phone ?? null,
      documentType: dto.documentType,
      documentNumber: dto.documentNumber,
      birthDate: dto.birthDate ? new Date(dto.birthDate) : null,
      nationality: dto.nationality ?? null,
      address: dto.address ?? null,
      preferences: {},
      metadata: {},
      status: UserStatus.PENDING_VERIFICATION,
    });
    const saved = await this.userRepo.save(user);
    const payload = { sub: saved.id, email: saved.email };
    const access_token = this.jwtService.sign(payload);
    return {
      user: this.sanitizeUser(saved),
      access_token,
    };
  }

  async login(dto: LoginDto): Promise<{ user: Partial<User>; access_token: string }> {
    const user = await this.userRepo.findOne({
      where: { email: dto.email.toLowerCase() },
    });
    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('Credenciales inválidas');
    }
    if (user.status === UserStatus.SUSPENDED) {
      throw new UnauthorizedException('Cuenta suspendida');
    }
    const payload = { sub: user.id, email: user.email };
    const access_token = this.jwtService.sign(payload);
    return {
      user: this.sanitizeUser(user),
      access_token,
    };
  }

  async validateUserById(id: string): Promise<User | null> {
    return this.userRepo.findOne({ where: { id } });
  }

  sanitizeUser(user: User): Partial<User> {
    const { passwordHash, ...rest } = user;
    return rest;
  }
}
