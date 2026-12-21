export interface AuthRole {
  name?: string;
  slug?: string;
}

export interface AuthUser {
  id?: string;
  _id?: string;
  name?: string;
  firstName?: string;
  lastName?: string;
  username?: string;
  email?: string;
  phone?: string;
  active?: boolean;
  status?: string;
  mustChangePassword?: boolean;
  role?: AuthRole | string;
  [key: string]: unknown;
}

export interface LoginCredentials {
  identifier: string;
  password: string;
}

export interface RegisterCredentials {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
}

export interface ChangePasswordCredentials {
  currentPassword?: string;
  newPassword: string;
}
