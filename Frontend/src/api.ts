const API_BASE =
  (import.meta as { env?: Record<string, string> }).env?.VITE_API_BASE ??
  (typeof window !== 'undefined' && (window as unknown as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__
    ? 'http://127.0.0.1:8080'
    : '');

let cachedCsrfToken: string | null = null;

export type Role = 'MANAGER' | 'MECHANIC' | 'INVENTORY_MANAGER';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface UsedPart {
  usedPartId: number | null;
  partCode: string;
  partName: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  approvalStatus: 'PENDING' | 'APPROVED' | 'REJECTED';
}

export interface TaskDto {
  taskId: string;
  invoiceId: string | null;
  description: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';
  assignedMechanicId: string;
  assignedMechanicName: string;
  billableHours: number;
  laborCharge: number;
  partsCost: number;
  totalTaskCost: number;
  usedParts: UsedPart[];
  createdAt: string;
}

export interface InventoryItemDto {
  partCode: string;
  partName: string;
  unitPrice: number;
  stockQuantity: number;
  reorderThreshold: number;
  lowStock: boolean;
}

export interface CustomerDto {
  id: string;
  name: string;
  phone: string;
  email: string;
  loyaltyPoints: number;
}

export interface EmployeeDto {
  id: string;
  type: Role;
  name: string;
  phone: string;
  email: string;
  baseSalary: number;
  monthlySalary: number;
  specialization: string | null;
  completedTasksCount: number | null;
  bonusPerTask: number | null;
  departmentBonus: number | null;
}

export interface InvoiceSummaryDto {
  invoiceId: string;
  customerId: string;
  customerName: string;
  licensePlate: string;
  subtotal: number;
  discountAmount: number;
  taxRate: number;
  totalAmount: number;
  paymentStatus: 'ISSUED' | 'PAID';
  issuedAt: string;
  settledAt: string | null;
}

function getCookie(name: string): string | null {
  const match = document.cookie.match(new RegExp(`(^| )${name}=([^;]+)`));
  return match ? decodeURIComponent(match[2]) : null;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };

  if (method !== 'GET' && method !== 'HEAD') {
    let csrf = getCookie('XSRF-TOKEN') || cachedCsrfToken;
    if (!csrf) {
      const csrfRes = await fetch(`${API_BASE}/api/v1/auth/csrf`, { credentials: 'include' });
      csrf = getCookie('XSRF-TOKEN');
      if (!csrf && csrfRes.ok) {
        try {
          const data = await csrfRes.json();
          csrf = data?.token ?? null;
        } catch {
          // ignore
        }
      }
      if (csrf) {
        cachedCsrfToken = csrf;
      }
    }
    if (csrf) {
      headers['X-XSRF-TOKEN'] = csrf;
    }
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  if (!res.ok) {
    let message = `HTTP ${res.status}`;
    try {
      const err = await res.json();
      message = err.message || err.error || message;
    } catch {
      // ignore
    }
    throw new Error(message);
  }

  if (res.status === 204) {
    return undefined as T;
  }
  return res.json();
}

export const api = {
  setupStatus: () => request<{ needsAdminSetup: boolean }>('/api/v1/auth/setup-status'),
  setupAdmin: (data: { name: string; email: string; phone: string; password: string }) =>
    request<AuthUser>('/api/v1/auth/setup-admin', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  me: () => request<AuthUser>('/api/v1/auth/me'),
  login: (email: string, password: string) =>
    request<AuthUser>('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  logout: () => request<void>('/api/v1/auth/logout', { method: 'POST' }),

  listCustomers: () => request<CustomerDto[]>('/api/v1/customers'),
  createCustomer: (data: { name: string; phone: string; email: string }) =>
    request<CustomerDto>('/api/v1/customers', { method: 'POST', body: JSON.stringify(data) }),

  listEmployees: () => request<EmployeeDto[]>('/api/v1/employees'),
  createEmployee: (data: {
    type: Role;
    name: string;
    phone: string;
    email: string;
    baseSalary: number;
    password: string;
    specialization?: string;
    bonusPerTask?: number;
    departmentBonus?: number;
  }) => request<EmployeeDto>('/api/v1/employees', { method: 'POST', body: JSON.stringify(data) }),

  listTasks: () => request<TaskDto[]>('/api/v1/tasks'),
  createTask: (invoiceId: string, data: { description: string; assignedMechanicId: string }) =>
    request<TaskDto>(`/api/v1/invoices/${invoiceId}/tasks`, { method: 'POST', body: JSON.stringify(data) }),
  startTask: (id: string) => request<TaskDto>(`/api/v1/tasks/${id}/start`, { method: 'POST' }),
  completeTask: (id: string) => request<TaskDto>(`/api/v1/tasks/${id}/complete`, { method: 'POST' }),

  listInventory: () => request<InventoryItemDto[]>('/api/v1/inventory'),
  createInventoryItem: (data: {
    partCode: string;
    partName: string;
    unitPrice: number;
    stockQuantity: number;
    reorderThreshold: number;
  }) => request<InventoryItemDto>('/api/v1/inventory', { method: 'POST', body: JSON.stringify(data) }),
  restockInventoryItem: (partCode: string, quantity: number) =>
    request<InventoryItemDto>(`/api/v1/inventory/${encodeURIComponent(partCode)}/restock`, {
      method: 'POST',
      body: JSON.stringify({ quantity }),
    }),

  listInvoices: () => request<InvoiceSummaryDto[]>('/api/v1/invoices'),
  createInvoice: (data: { customerId: string; licensePlate: string; taxRate: number }) =>
    request<InvoiceSummaryDto>('/api/v1/invoices', { method: 'POST', body: JSON.stringify(data) }),
  payInvoice: (invoiceId: string) =>
    request<InvoiceSummaryDto>(`/api/v1/invoices/${invoiceId}/pay`, { method: 'POST' }),
};
