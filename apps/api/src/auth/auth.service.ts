import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { createHash, randomBytes } from 'crypto';
import { Response } from 'express';
import { User } from '../database/entities/user.entity';
import { Session } from '../database/entities/session.entity';
import { LoginDto } from './dto/login.dto';
import { LoginRateLimitService } from './login-rate-limit.service';

@Injectable()
export class AuthService {
  private readonly inactivityMs: number;
  private readonly cookieName: string;
  private readonly cookieSecret: string;

  constructor(
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    @InjectRepository(Session) private readonly sessionRepo: Repository<Session>,
    private readonly rateLimitService: LoginRateLimitService,
  ) {
    this.inactivityMs = Number(process.env.SESSION_INACTIVITY_MS ?? 3_600_000);
    this.cookieName = process.env.SESSION_COOKIE_NAME ?? 'ecommerce_session';
    this.cookieSecret = process.env.SESSION_SECRET ?? 'dev-secret';
  }

  getCookieName(): string {
    return this.cookieName;
  }

  getCookieOptions() {
    const isProd = process.env.NODE_ENV === 'production';
    return {
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax' as const,
      path: '/',
      maxAge: this.inactivityMs,
    };
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(`${token}:${this.cookieSecret}`).digest('hex');
  }

  async login(dto: LoginDto, ip: string, res: Response) {
    if (!dto.email?.trim() || !dto.password) {
      throw new BadRequestException('Email and password are required');
    }

    await this.rateLimitService.checkAndRecord(ip, dto.email);

    const user = await this.userRepo.findOne({
      where: { email: dto.email.toLowerCase().trim() },
    });

    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('Invalid email or password');
    }

    await this.rateLimitService.clearForAccount(dto.email);

    const token = randomBytes(32).toString('hex');
    const now = new Date();

    await this.sessionRepo.save(
      this.sessionRepo.create({
        userId: user.id,
        tokenHash: this.hashToken(token),
        lastActivityAt: now,
      }),
    );

    res.cookie(this.cookieName, token, this.getCookieOptions());

    return { email: user.email };
  }

  async logout(token: string | undefined, res: Response) {
    if (token) {
      await this.sessionRepo.delete({ tokenHash: this.hashToken(token) });
    }
    res.clearCookie(this.cookieName, this.getCookieOptions());
    return { success: true };
  }

  async validateSession(token: string): Promise<Session | null> {
    const session = await this.sessionRepo.findOne({
      where: { tokenHash: this.hashToken(token) },
      relations: ['user'],
    });

    if (!session) {
      return null;
    }

    const inactiveMs = Date.now() - session.lastActivityAt.getTime();
    if (inactiveMs > this.inactivityMs) {
      await this.sessionRepo.delete({ id: session.id });
      return null;
    }

    session.lastActivityAt = new Date();
    await this.sessionRepo.save(session);
    return session;
  }

  async getMe(token: string | undefined) {
    if (!token) {
      throw new UnauthorizedException('Not authenticated');
    }

    const session = await this.validateSession(token);
    if (!session) {
      throw new UnauthorizedException('Session expired due to inactivity');
    }

    return { email: session.user.email };
  }
}
