import { Module, forwardRef } from '@nestjs/common';
import { AdminController } from './admin.controller';
import { UsersModule } from '../users/users.module';
import { PropertiesModule } from '../properties/properties.module';
import { BookingsModule } from '../bookings/bookings.module';
import { ReviewsModule } from '../reviews/reviews.module';

@Module({
  imports: [
    forwardRef(() => UsersModule),
    forwardRef(() => PropertiesModule),
    forwardRef(() => BookingsModule),
    forwardRef(() => ReviewsModule),
  ],
  controllers: [AdminController],
})
export class AdminModule { }

