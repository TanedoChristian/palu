import type { QueryResultRow } from 'pg';
import { pool } from '../config/db.js';
import type { UserRow } from '../types/user.js';

function mapUserRow(row: QueryResultRow): UserRow {
  return row as UserRow;
}

export async function findUserByEmail(email: string): Promise<UserRow | null> {
  const { rows } = await pool.query(
    `SELECT id, username, email, phone, first_name, last_name, password_hash, created_at, updated_at
     FROM users WHERE lower(email) = lower($1)`,
    [email]
  );
  return rows[0] ? mapUserRow(rows[0]) : null;
}

export async function findUserByPhone(phoneE164: string): Promise<UserRow | null> {
  const { rows } = await pool.query(
    `SELECT id, username, email, phone, first_name, last_name, password_hash, created_at, updated_at
     FROM users WHERE phone = $1`,
    [phoneE164]
  );
  return rows[0] ? mapUserRow(rows[0]) : null;
}

export async function findUserByUsername(username: string): Promise<UserRow | null> {
  const { rows } = await pool.query(
    `SELECT id, username, email, phone, first_name, last_name, password_hash, created_at, updated_at
     FROM users WHERE lower(username) = lower($1)`,
    [username]
  );
  return rows[0] ? mapUserRow(rows[0]) : null;
}

export async function findUserById(id: string): Promise<Omit<UserRow, 'password_hash'> | null> {
  const { rows } = await pool.query(
    `SELECT id, username, email, phone, first_name, last_name, created_at, updated_at
     FROM users WHERE id = $1`,
    [id]
  );
  return rows[0] ? (rows[0] as Omit<UserRow, 'password_hash'>) : null;
}

export interface CreateUserInput {
  username: string;
  email: string;
  phone: string;
  firstName: string;
  lastName: string;
  passwordHash: string;
}

export async function createUser(data: CreateUserInput): Promise<Omit<UserRow, 'password_hash'>> {
  const { rows } = await pool.query(
    `INSERT INTO users (username, email, phone, first_name, last_name, password_hash)
     VALUES ($1, lower($2), $3, $4, $5, $6)
     RETURNING id, username, email, phone, first_name, last_name, created_at, updated_at`,
    [
      data.username,
      data.email,
      data.phone,
      data.firstName,
      data.lastName,
      data.passwordHash,
    ]
  );
  return rows[0] as Omit<UserRow, 'password_hash'>;
}
