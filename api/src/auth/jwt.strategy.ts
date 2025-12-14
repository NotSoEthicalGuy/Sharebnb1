import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private configService: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (request: Request) => {
          return request?.cookies?.token;
        },
      ]),
      ignoreExpiration: false,
      secretOrKey: configService.get('JWT_SECRET') || 'fasefraw4r5r3wq45wdfgw34twdfg',
    });
  }

  async validate(payload: any) {
    if (!payload) {
      return null; // Return null for optional auth
    }
    return {
      id: payload.id,
      email: payload.email,
      name: payload.name,
      role: payload.role || 'user',
      is_banned: payload.is_banned || false,
      ban_reason: payload.ban_reason || null,
      banned_at: payload.banned_at || null
    };
  }
}

