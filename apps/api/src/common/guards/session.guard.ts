import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { AuthService } from '../../auth/auth.service';

export interface AuthenticatedRequest extends Request {
  user?: { id: string; email: string };
  sessionId?: string;
}

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(private readonly authService: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const response = context.switchToHttp().getResponse<Response>();
    const cookieName = this.authService.getCookieName();
    const token = request.cookies?.[cookieName];

    if (!token) {
      throw new UnauthorizedException('Authentication required');
    }

    const session = await this.authService.validateSession(token);
    if (!session) {
      response.clearCookie(cookieName, this.authService.getCookieOptions());
      throw new UnauthorizedException('Session expired or invalid');
    }

    request.user = { id: session.user.id, email: session.user.email };
    request.sessionId = session.id;
    return true;
  }
}
