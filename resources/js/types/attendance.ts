export type Option = { value: string; label: string };

export type Paginated<T> = {
    data: T[];
    current_page: number;
    last_page: number;
    total: number;
    from: number | null;
    to: number | null;
    prev_page_url: string | null;
    next_page_url: string | null;
};

export type Filters = {
    search?: string | null;
    department?: string | null;
    type?: string | null;
};

export type EmployeeSummary = {
    id: number;
    name: string;
    type: string;
    department: string;
    has_photo: boolean;
    can_manage_attendance: boolean;
};

export type AttendanceRow = {
    id: number;
    date: string;
    time_in: string;
    time_out: string | null;
    has_photo_in: boolean;
    has_photo_out: boolean;
    worked: number;
    late: number | null;
    undertime: number | null;
};

export type Device = {
    id: number;
    name: string;
    mac_address: string;
    is_active: boolean;
};

export type ActivityRow = {
    id: number;
    user: string | null;
    employee: string | null;
    action: string;
    details: Record<string, unknown> | null;
    created_at: string;
};
