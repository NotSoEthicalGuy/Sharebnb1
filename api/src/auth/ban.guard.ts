import { Injectable, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class BanGuard extends AuthGuard('jwt') {
  canActivate(context: ExecutionContext) {
    return super.canActivate(context);
  }

  handleRequest(err: any, user: any, info: any) {
    if (err || !user) {
      throw err || new ForbiddenException('Authentication required');
    }

    // Check if user is banned
    if (user.is_banned) {
      throw new ForbiddenException(
        'Your account has been suspended. Contact support for more information.'
      );
    }

    return user;
  }
}
