import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { Pool } from 'pg';

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private pool: Pool;

  async onModuleInit() {
    this.pool = new Pool({
      user: 'postgres',
      host: 'localhost',
      database: 'postgres',
      password: 'postgres123',
      port: 5432,
    });
    await this.pool.connect();
    console.log('✅ Conectado a PostgreSQL');
  }

  async query(query: string, params?: any[]) {
    return this.pool.query(query, params);
  }

  async onModuleDestroy() {
    await this.pool.end();
  }
}
