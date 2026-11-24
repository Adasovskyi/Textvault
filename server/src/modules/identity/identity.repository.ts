import { query } from '../../shared/database/db';
import { UserEntity } from './identity.types';

export class IdentityRepository {
    public async findByEmail(email: string): Promise<UserEntity | null> {
        const result = await query<UserEntity>(
            'SELECT id, email, password_hash, created_at FROM users WHERE email = $1',
            [email.toLowerCase().trim()]
        );
        return result.rows[0] || null;
    }

    public async findById(id: string): Promise<UserEntity | null> {
        const result = await query<UserEntity>(
            'SELECT id, email, password_hash, created_at FROM users WHERE id = $1',
            [id]
        );
        return result.rows[0] || null;
    }

    public async createUser(email: string, passwordHash: string): Promise<UserEntity> {
        const result = await query<UserEntity>(
            `INSERT INTO users (email, password_hash)
       VALUES ($1, $2)
       RETURNING id, email, password_hash, created_at`,
            [email.toLowerCase().trim(), passwordHash]
        );
        return result.rows[0];
    }

    public async deleteById(id: string): Promise<void> {
        await query('DELETE FROM users WHERE id = $1', [id]);
    }
}

export const identityRepository = new IdentityRepository();