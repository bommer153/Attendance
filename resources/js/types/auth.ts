export type User = {
    id: number;
    name: string;
    username: string;
    role: 'mis' | 'msu' | 'hr' | 'device';
    avatar?: string;
    two_factor_enabled?: boolean;
    created_at: string;
    updated_at: string;
    [key: string]: unknown;
};

export type Auth = {
    user: User;
    can: Record<
        'admin' | 'employees' | 'posts' | 'devices' | 'attendance',
        boolean
    >;
};

export type TwoFactorSetupData = {
    svg: string;
    url: string;
};

export type TwoFactorSecretKey = {
    secretKey: string;
};
