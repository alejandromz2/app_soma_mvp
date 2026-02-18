import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Role } from '../memberships/entities/role.entity';
import { User } from '../users/entities/user.entity';
import { SeedsService } from './seeds.service';

@Module({
  imports: [TypeOrmModule.forFeature([Role, User])],
  providers: [SeedsService],
})
export class SeedsModule {}
