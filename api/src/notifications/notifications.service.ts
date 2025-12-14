import { Injectable, Inject } from '@nestjs/common';
import { Pool } from 'pg';

@Injectable()
export class NotificationsService {
  constructor(@Inject('DATABASE_POOL') private pool: Pool) {}

  async create(notificationData: {
    user_id: number;
    type: string;
    title: string;
    message: string;
    related_id?: number;
    related_type?: string;
  }) {
    const { user_id, type, title, message, related_id, related_type } = notificationData;

    const query = `
      INSERT INTO notifications (user_id, type, title, message, related_id, related_type, is_read, created_at)
      VALUES ($1, $2, $3, $4, $5, $6, false, NOW())
      RETURNING *
    `;

    const values = [user_id, type, title, message, related_id || null, related_type || null];
    const result = await this.pool.query(query, values);
    return result.rows[0];
  }

  async findByUser(userId: number, unreadOnly: boolean = false) {
    let query = `
      SELECT * FROM notifications
      WHERE user_id = $1
    `;

    const values: any[] = [userId];

    if (unreadOnly) {
      query += ' AND is_read = false';
    }

    query += ' ORDER BY created_at DESC LIMIT 50';

    const result = await this.pool.query(query, values);
    return result.rows;
  }

  async markAsRead(notificationId: number, userId: number) {
    const query = `
      UPDATE notifications
      SET is_read = true, read_at = NOW()
      WHERE id = $1 AND user_id = $2
      RETURNING *
    `;

    const result = await this.pool.query(query, [notificationId, userId]);
    return result.rows[0];
  }

  async markAllAsRead(userId: number) {
    const query = `
      UPDATE notifications
      SET is_read = true, read_at = NOW()
      WHERE user_id = $1 AND is_read = false
      RETURNING *
    `;

    const result = await this.pool.query(query, [userId]);
    return result.rows;
  }

  async getUnreadCount(userId: number) {
    const query = `
      SELECT COUNT(*) as count
      FROM notifications
      WHERE user_id = $1 AND is_read = false
    `;

    const result = await this.pool.query(query, [userId]);
    return parseInt(result.rows[0].count);
  }

  async delete(notificationId: number, userId: number) {
    const query = `
      DELETE FROM notifications
      WHERE id = $1 AND user_id = $2
      RETURNING id
    `;

    const result = await this.pool.query(query, [notificationId, userId]);
    return result.rows[0];
  }
}

