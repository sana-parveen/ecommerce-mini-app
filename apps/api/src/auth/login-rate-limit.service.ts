import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThan } from 'typeorm';
import { LoginAttempt } from '../database/entities/login-attempt.entity';

@Injectable()
export class LoginRateLimitService {
  private readonly windowMs: number;
  private readonly maxAttempts: number;

  constructor(
    @InjectRepository(LoginAttempt)
    private readonly loginAttemptRepo: Repository<LoginAttempt>,
  ) {
    this.windowMs = Number(process.env.LOGIN_RATE_LIMIT_WINDOW_MS ?? 900_000);
    this.maxAttempts = Number(process.env.LOGIN_RATE_LIMIT_MAX_ATTEMPTS ?? 5);
  }

  async checkAndRecord(ip: string, email: string): Promise<void> {
    const since = new Date(Date.now() - this.windowMs);
    const keys = [`ip:${ip}`, `account:${email.toLowerCase()}`];

    for (const key of keys) {
      const count = await this.loginAttemptRepo.count({
        where: { key, createdAt: MoreThan(since) },
      });

      if (count >= this.maxAttempts) {
        throw new HttpException(
          'Too many login attempts. Please try again later.',
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
    }

    await this.loginAttemptRepo.save(
      keys.map((key) => this.loginAttemptRepo.create({ key })),
    );
  }

  async clearForAccount(email: string): Promise<void> {
    await this.loginAttemptRepo.delete({ key: `account:${email.toLowerCase()}` });
  }
}
