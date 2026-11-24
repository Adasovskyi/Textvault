export interface UserEntity {
    id: string;
    email: string;
    password_hash: string;
    created_at: string;
}

export interface RegisterRequestDto {
    email: string;
    password: string;
}

export interface LoginRequestDto {
    email: string;
    password: string;
}

export interface DeleteAccountRequestDto {
    password: string;
}