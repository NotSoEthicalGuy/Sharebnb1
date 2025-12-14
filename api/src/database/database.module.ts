import { Module, Global } from '@nestjs/common';
import { Pool } from 'pg';
import { ConfigService } from '@nestjs/config';

@Global()
@Module({
  providers: [
    {
      provide: 'DATABASE_POOL',
      useFactory: (configService: ConfigService) => {
        const pool = new Pool({
          host: configService.get('PG_HOST'),
          port: parseInt(configService.get('PG_PORT') || '5432'),
          user: configService.get('PG_USER'),
          password: configService.get('PG_PASSWORD'),
          database: configService.get('PG_DATABASE'),
        });

        pool.connect()
          .then(() => console.log('Connected to PostgreSQL'))
          .catch((err) => console.error('DATABASE CONNECTION ERROR:', err));

        return pool;
      },
      inject: [ConfigService],
    },
  ],
  exports: ['DATABASE_POOL'],
})
export class DatabaseModule {}

