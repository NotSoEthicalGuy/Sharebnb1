import { Module, forwardRef } from '@nestjs/common';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { AuthModule } from '../auth/auth.module';
import { DatabaseModule } from '../database/database.module';
import { PropertiesModule } from '../properties/properties.module';

@Module({
  imports: [forwardRef(() => AuthModule), DatabaseModule, forwardRef(() => PropertiesModule)],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}

