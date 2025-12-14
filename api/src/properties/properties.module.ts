import { Module, forwardRef } from '@nestjs/common';
import { PropertiesController } from './properties.controller';
import { PropertiesService } from './properties.service';
import { AuthModule } from '../auth/auth.module';
import { DatabaseModule } from '../database/database.module';
import { ReviewsModule } from '../reviews/reviews.module';
import { BookingsModule } from '../bookings/bookings.module';

@Module({
  imports: [
    forwardRef(() => AuthModule),
    DatabaseModule,
    forwardRef(() => ReviewsModule),
    forwardRef(() => BookingsModule),
  ],
  controllers: [PropertiesController],
  providers: [PropertiesService],
  exports: [PropertiesService],
})
export class PropertiesModule {}

