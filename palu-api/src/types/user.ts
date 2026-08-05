export interface UserRow {
  id: string;
  username: string;
  email: string;
  phone: string;
  first_name: string;
  last_name: string;
  password_hash: string;
  created_at: Date;
  updated_at: Date;
}

/** Safe to return from APIs */
export interface UserPublic {
  id: string;
  username: string;
  email: string;
  phone: string;
  first_name: string;
  last_name: string;
  created_at: Date;
  updated_at: Date;
}

export function toPublicUser(row: UserRow): UserPublic {
  return {
    id: row.id,
    username: row.username,
    email: row.email,
    phone: row.phone,
    first_name: row.first_name,
    last_name: row.last_name,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export function toPublicUserSafe(row: Omit<UserRow, 'password_hash'>): UserPublic {
  return {
    id: row.id,
    username: row.username,
    email: row.email,
    phone: row.phone,
    first_name: row.first_name,
    last_name: row.last_name,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}
