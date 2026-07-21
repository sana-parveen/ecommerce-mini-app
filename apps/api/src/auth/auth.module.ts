import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../database/entities/user.entity';
import { Session } from '../database/entities/session.entity';
import { LoginAttempt } from '../database/entities/login-attempt.entity';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { LoginRateLimitService } from './login-rate-limit.service';
import { SessionGuard } from '../common/guards/session.guard';

@Module({
  imports: [TypeOrmModule.forFeature([User, Session, LoginAttempt])],
  controllers: [AuthController],
  providers: [AuthService, LoginRateLimitService, SessionGuard],
  exports: [AuthService, SessionGuard],
})
export class AuthModule {}
