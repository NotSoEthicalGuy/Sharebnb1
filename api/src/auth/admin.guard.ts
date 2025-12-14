import { Injectable, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { JwtAuthGuard } from './jwt-auth.guard';

@Injectable()
export class AdminGuard extends JwtAuthGuard {
  canActivate(context: ExecutionContext) {
    return super.canActivate(context);
  }

  handleRequest(err: any, user: any, info: any) {
    if (err || !user) {
      throw err || new ForbiddenException('Authentication required');
    }

    // Check if user has admin role
    // The role field might be 'role' or 'user_role' depending on your schema
    const userRole = user.role || user.user_role;
    if (userRole !== 'admin') {
      throw new ForbiddenException('Admin access required');
    }

    return user;
  }
}

