import { Pool, QueryResult, QueryResultRow } from 'pg';
import { env } from '../config/env';

export const pool = new Pool({
    connectionString: env.DATABASE_URL,
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
});

pool.on('error', (err: Error) => {
    console.error('An unexpected PostgreSQL client error:', err);
});

export const query = async <T extends QueryResultRow = any>(
    text: string,
    params?: unknown[]
): Promise<QueryResult<T>> => {
    return pool.query<T>(text, params);
};

export const checkDatabaseConnection = async (): Promise<void> => {
    const client = await pool.connect();
    try {
        await client.query('SELECT 1');
        console.log('Successful connection to the PostgreSQL DBMS');
    } finally {
        client.release();
    }
};