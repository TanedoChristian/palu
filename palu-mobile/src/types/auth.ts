export type UserPublic = {
  id: string;
  username: string;
  email: string;
  phone: string;
  first_name: string;
  last_name: string;
  created_at: string;
  updated_at: string;
};

export type AuthTokens = {
  token: string;
  expiresIn: string;
};

export type AuthSuccess = {
  user: UserPublic;
  auth: AuthTokens;
};

export type SendOtpPurpose = 'register' | 'login';

export type SendOtpPayload = {
  phone: string;
  purpose: SendOtpPurpose;
};

export type RegisterPayload = {
  username: string;
  email: string;
  phone: string;
  firstName: string;
  lastName: string;
  password: string;
  smsCode: string;
};

export type LoginPayload = {
  email: string;
  password: string;
};
