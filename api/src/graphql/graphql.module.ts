import { Module } from '@nestjs/common';
import { GraphQLModule as NestGraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { join } from 'path';
import { DashboardResolver } from './resolvers/dashboard.resolver';
import { AnalyticsResolver } from './resolvers/analytics.resolver';
import { UsersModule } from '../users/users.module';
import { PropertiesModule } from '../properties/properties.module';
import { BookingsModule } from '../bookings/bookings.module';
import { ReviewsModule } from '../reviews/reviews.module';
import { DatabaseModule } from '../database/database.module';

@Module({
  imports: [
    NestGraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: join(process.cwd(), 'src/schema.gql'),
      sortSchema: true,
      playground: true,
      introspection: true,
      path: '/api/graphql',
      context: ({ req, res }) => ({ req, res }),
    }),
    DatabaseModule,
    UsersModule,
    PropertiesModule,
    BookingsModule,
    ReviewsModule,
  ],
  providers: [DashboardResolver, AnalyticsResolver],
})
export class GraphQLApiModule {}

