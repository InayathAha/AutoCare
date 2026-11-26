import { useEffect, useState, type ReactNode } from 'react';
import {
  api,
  type AuthUser,
  type CustomerDto,
  type EmployeeDto,
  type InventoryItemDto,
  type InvoiceSummaryDto,
  type Role,
  type TaskDto,
} from './api';

const money = (n: number) => `$${n.toFixed(2)}`;

function navForRole(role: Role): string[] {
  if (role === 'MECHANIC') return ['Dashboard', 'Task Board'];
  if (role === 'INVENTORY_MANAGER') return ['Inventory', 'Part Approvals'];
  return ['Dashboard', 'Customers', 'Employees', 'Task Board', 'Inventory', 'Part Approvals', 'Invoices'];
}

function Lamp({ status }: { status: string }) {
  const color = ['PAID', 'COMPLETED', 'APPROVED', 'SYSTEM ONLINE', 'IN STOCK'].includes(status)
    ? 'text-ok'
    : ['IN_PROGRESS', 'MECHANIC'].includes(status)
      ? 'text-teal'
      : ['LOW STOCK', 'ISSUED', 'PENDING'].includes(status)
        ? 'text-orange'
        : ['ERROR', 'REJECTED'].includes(status)
          ? 'text-error'
          : 'text-secondary';
  return (
    <span className={`inline-flex items-center gap-2 whitespace-nowrap font-mono text-xs tracking-wide ${color}`}>
      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current shadow-[0_0_7px_currentColor]" />
      {status.replace('_', ' ')}
    </span>
  );
}

function Button({
  children,
  onClick,
  secondary = false,
  disabled = false,
  type = 'button',
}: {
  children: ReactNode;
  onClick?: () => void;
  secondary?: boolean;
  disabled?: boolean;
  type?: 'button' | 'submit';
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex min-h-10 items-center justify-center gap-2 border px-4 font-heading text-sm font-semibold uppercase tracking-widest transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
        secondary
          ? 'border-line bg-panel text-cream hover:border-amber hover:text-amber'
          : 'border-amber bg-amber text-base hover:bg-[#ffc342]'
      }`}
    >
      {children}
    </button>
  );
}

function Panel({ title, code, action, children }: { title?: string; code?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="relative min-w-0 border border-line bg-panel">
      <span className="absolute -left-px -top-px h-2 w-2 border-l border-t border-secondary" />
      <span className="absolute -bottom-px -right-px h-2 w-2 border-b border-r border-secondary" />
      {title && (
        <div className="flex min-h-14 items-center justify-between gap-3 border-b border-line px-5">
          <h2 className="font-heading text-lg font-semibold uppercase tracking-widest">
            {title} {code && <span className="ml-2 font-mono text-xs text-secondary">{code}</span>}
          </h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  const [page, setPage] = useState('Dashboard');
  const [toast, setToast] = useState('');
  const [search, setSearch] = useState('');

  const [customers, setCustomers] = useState<CustomerDto[]>([]);
  const [employees, setEmployees] = useState<EmployeeDto[]>([]);
  const [tasks, setTasks] = useState<TaskDto[]>([]);
  const [parts, setParts] = useState<InventoryItemDto[]>([]);
  const [invoices, setInvoices] = useState<InvoiceSummaryDto[]>([]);

  // Quick form states
  const [newTaskInvoiceId, setNewTaskInvoiceId] = useState('');
  const [newTaskMechanicId, setNewTaskMechanicId] = useState('');
  const [newTaskDesc, setNewTaskDesc] = useState('');
  const [partTaskId, setPartTaskId] = useState('');
  const [partCodeInput, setPartCodeInput] = useState('');
  const [partQtyInput, setPartQtyInput] = useState('1');

  useEffect(() => {
    api
      .me()
      .then((u) => {
        setUser(u);
        setPage(navForRole(u.role)[0]);
      })
      .catch(() => setUser(null))
      .finally(() => setAuthChecked(true));
  }, []);

  async function loadData(u: AuthUser) {
    try {
      if (u.role === 'MANAGER') {
        const [c, e, t, p, inv] = await Promise.all([
          api.listCustomers(),
          api.listEmployees(),
          api.listTasks(),
          api.listInventory(),
          api.listInvoices(),
        ]);
        setCustomers(c);
        setEmployees(e);
        setTasks(t);
        setParts(p);
        setInvoices(inv);
      } else if (u.role === 'MECHANIC') {
        const [t, p] = await Promise.all([api.listTasks(), api.listInventory()]);
        setTasks(t);
        setParts(p);
      } else if (u.role === 'INVENTORY_MANAGER') {
        const [t, p] = await Promise.all([api.listTasks(), api.listInventory()]);
        setTasks(t);
        setParts(p);
      }
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Failed to load data');
    }
  }

  useEffect(() => {
    if (user) loadData(user);
  }, [user]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 4500);
    return () => clearTimeout(t);
  }, [toast]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError('');
    try {
      const u = await api.login(loginEmail, loginPassword);
      setUser(u);
      setPage(navForRole(u.role)[0]);
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Login failed');
    }
  }

  async function handleLogout() {
    await api.logout();
    setUser(null);
    setCustomers([]);
    setEmployees([]);
    setTasks([]);
    setParts([]);
    setInvoices([]);
  }

  if (!authChecked) {
    return <div className="flex min-h-screen items-center justify-center bg-base font-mono text-cream">CONNECTING TO AUTOCARE...</div>;
  }

  if (!user) {
    return (
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-base p-6 font-body text-cream">
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage: 'radial-gradient(circle at 20% 20%, rgba(255,176,0,0.14), transparent 45%), linear-gradient(to right, #2A2A32 1px, transparent 1px), linear-gradient(to bottom, #2A2A32 1px, transparent 1px)',
            backgroundSize: '100% 100%, 48px 48px, 48px 48px',
          }}
        />
        <div className="relative z-10 grid w-full max-w-4xl border border-line bg-panel md:grid-cols-2">
          <span className="absolute -left-px -top-px h-3 w-3 border-l-2 border-t-2 border-amber" />
          <span className="absolute -bottom-px -right-px h-3 w-3 border-b-2 border-r-2 border-amber" />

          <div className="relative hidden flex-col justify-between overflow-hidden border-r border-line bg-raised p-8 md:flex">
            <img
              src="/images/A.jpg"
              alt="AutoCare Workshop"
              className="absolute inset-0 h-full w-full object-cover opacity-35 grayscale"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-base via-base/70 to-transparent" />
            <div className="relative z-10 flex items-center justify-between">
              <span className="font-mono text-xs uppercase tracking-widest text-secondary">BAY-01 // TERMINAL</span>
              <Lamp status="SYSTEM ONLINE" />
            </div>
            <div className="relative z-10 space-y-3">
              <div className="font-heading text-4xl font-extrabold italic tracking-wide">
                AUTO<span className="text-amber">CARE</span>
              </div>
              <p className="font-mono text-xs leading-relaxed text-secondary">
                GARAGE &amp; SERVICE MANAGEMENT SYSTEM. JOB CARDS, DIAGNOSTICS, INVENTORY &amp; BILLING.
              </p>
            </div>
          </div>

          <div className="p-8 md:p-10">
            <div className="mb-6 flex items-center justify-between border-b border-line pb-4">
              <div>
                <div className="font-heading text-2xl font-bold italic tracking-wide md:hidden">
                  AUTO<span className="text-amber">CARE</span>
                </div>
                <p className="font-mono text-xs uppercase tracking-widest text-secondary">OPERATOR AUTHENTICATION</p>
              </div>
              <span className="font-mono text-xs text-amber">AUTH-01</span>
            </div>

            <form onSubmit={handleLogin} className="space-y-5">
              <label className="block">
                <span className="mb-2 block font-heading text-sm uppercase tracking-widest text-secondary">Email</span>
                <input
                  type="email"
                  required
                  placeholder="operator@autocare.local"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  className="min-h-11 w-full border-b border-secondary bg-raised px-3 text-sm text-cream outline-none transition-colors focus:border-amber"
                />
              </label>
              <label className="block">
                <span className="mb-2 block font-heading text-sm uppercase tracking-widest text-secondary">Password</span>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="min-h-11 w-full border-b border-secondary bg-raised px-3 text-sm text-cream outline-none transition-colors focus:border-amber"
                />
              </label>
              {loginError && <p className="border-l-2 border-error bg-error/10 p-3 text-sm text-cream">{loginError}</p>}
              <div className="pt-2">
                <Button type="submit">Sign In to Workshop</Button>
              </div>
            </form>
          </div>
        </div>
      </div>
    );
  }

  const nav = navForRole(user.role);
  const pendingPartRequests = tasks.flatMap((t) =>
    t.usedParts
      .filter((p) => p.approvalStatus === 'PENDING' && p.usedPartId != null)
      .map((p) => ({ task: t, part: p }))
  );

  return (
    <div className="min-h-screen bg-base font-body text-cream">
      <header className="border-b border-line bg-base">
        <div className="flex min-h-16 flex-wrap items-center px-6 lg:px-8">
          <span className="mr-8 font-heading text-2xl font-bold italic tracking-wide">
            AUTO<span className="text-amber">CARE</span>
          </span>
          <nav className="flex flex-1 overflow-x-auto">
            {nav.map((n) => (
              <button
                key={n}
                onClick={() => setPage(n)}
                className={`min-h-16 shrink-0 border-x border-transparent px-4 font-heading text-sm font-semibold uppercase tracking-wider ${
                  page === n ? 'border-x-line bg-raised text-amber' : 'text-secondary hover:text-cream'
                }`}
              >
                {n}
                {n === 'Part Approvals' && pendingPartRequests.length > 0 && (
                  <span className="ml-2 bg-orange px-1.5 py-0.5 font-mono text-xs text-base">{pendingPartRequests.length}</span>
                )}
              </button>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-4">
            <div className="text-right">
              <div className="font-heading text-sm uppercase">{user.name}</div>
              <div className="font-mono text-xs text-amber">{user.role}</div>
            </div>
            <Button secondary onClick={handleLogout}>
              Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="px-6 py-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <h1 className="font-heading text-3xl font-bold uppercase tracking-wide">{page}</h1>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search..."
            className="min-h-10 border border-line bg-panel px-3 text-sm outline-none focus:border-amber"
          />
        </div>

        {page === 'Dashboard' && (
          <div className="grid gap-5 md:grid-cols-3">
            <Panel title="Tasks" code={`${tasks.length} TOTAL`}>
              <div className="p-5 font-mono text-3xl text-amber">{tasks.filter((t) => t.status !== 'COMPLETED').length} ACTIVE</div>
            </Panel>
            <Panel title="Low Stock Parts" code="INVENTORY">
              <div className="p-5 font-mono text-3xl text-orange">{parts.filter((p) => p.lowStock).length} ALERTS</div>
            </Panel>
            <Panel title="Pending Part Approvals" code="APPROVALS">
              <div className="p-5 font-mono text-3xl text-teal">{pendingPartRequests.length} PENDING</div>
            </Panel>
          </div>
        )}

        {page === 'Customers' && user.role === 'MANAGER' && (
          <Panel title="Customer Register" code={`${customers.length} RECORDS`}>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="h-11 bg-raised font-heading uppercase text-secondary">
                  <tr>
                    <th className="px-5">Name</th>
                    <th className="px-5">Phone</th>
                    <th className="px-5">Email</th>
                    <th className="px-5">Points</th>
                  </tr>
                </thead>
                <tbody>
                  {customers
                    .filter((c) => `${c.name} ${c.email}`.toLowerCase().includes(search.toLowerCase()))
                    .map((c) => (
                      <tr key={c.id} className="h-14 border-t border-line">
                        <td className="px-5">{c.name}</td>
                        <td className="px-5 font-mono text-xs">{c.phone}</td>
                        <td className="px-5 text-secondary">{c.email}</td>
                        <td className="px-5 font-mono text-amber">{c.loyaltyPoints}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </Panel>
        )}

        {page === 'Employees' && user.role === 'MANAGER' && (
          <div className="grid gap-5 md:grid-cols-3">
            {employees.map((e) => (
              <Panel key={e.id}>
                <div className="p-5">
                  <div className="mb-3 flex justify-between">
                    <span className="font-mono text-xs text-secondary">{e.email}</span>
                    <Lamp status={e.type} />
                  </div>
                  <h3 className="font-heading text-xl uppercase">{e.name}</h3>
                  <div className="mt-3 font-mono text-sm text-amber">Salary: {money(e.monthlySalary)}</div>
                </div>
              </Panel>
            ))}
          </div>
        )}

        {page === 'Task Board' && (
          <div className="space-y-6">
            {user.role === 'MANAGER' && (
              <Panel title="Assign Task (Administrator Only)">
                <form
                  className="grid gap-4 p-5 md:grid-cols-4"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    try {
                      await api.createTask(newTaskInvoiceId, {
                        description: newTaskDesc,
                        assignedMechanicId: newTaskMechanicId,
                      });
                      setNewTaskDesc('');
                      setToast('Task assigned');
                      loadData(user);
                    } catch (err) {
                      setToast(err instanceof Error ? err.message : 'Failed to assign task');
                    }
                  }}
                >
                  <select
                    required
                    value={newTaskInvoiceId}
                    onChange={(e) => setNewTaskInvoiceId(e.target.value)}
                    className="min-h-10 border border-line bg-raised px-3 text-sm"
                  >
                    <option value="">Select Open Invoice...</option>
                    {invoices
                      .filter((i) => i.paymentStatus === 'OPEN')
                      .map((i) => (
                        <option key={i.invoiceId} value={i.invoiceId}>
                          {i.licensePlate} ({i.invoiceId.slice(0, 8)})
                        </option>
                      ))}
                  </select>
                  <select
                    required
                    value={newTaskMechanicId}
                    onChange={(e) => setNewTaskMechanicId(e.target.value)}
                    className="min-h-10 border border-line bg-raised px-3 text-sm"
                  >
                    <option value="">Select Mechanic...</option>
                    {employees
                      .filter((e) => e.type === 'MECHANIC')
                      .map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                  </select>
                  <input
                    required
                    placeholder="Task description..."
                    value={newTaskDesc}
                    onChange={(e) => setNewTaskDesc(e.target.value)}
                    className="min-h-10 border border-line bg-raised px-3 text-sm"
                  />
                  <Button type="submit">Assign Task</Button>
                </form>
              </Panel>
            )}

            <div className="grid gap-5 md:grid-cols-2">
              {tasks
                .filter((t) => t.description.toLowerCase().includes(search.toLowerCase()))
                .map((t) => (
                  <Panel key={t.taskId}>
                    <div className="p-5">
                      <div className="mb-3 flex items-center justify-between">
                        <Lamp status={t.status} />
                        <span className="font-mono text-xs text-amber">{money(t.totalTaskCost)}</span>
                      </div>
                      <h3 className="font-heading text-xl uppercase">{t.description}</h3>
                      <p className="mt-1 text-sm text-secondary">Mechanic: {t.assignedMechanicName}</p>
                      <div className="mt-4 space-y-2 border-t border-line pt-3">
                        <div className="font-mono text-xs text-secondary">PARTS ({t.usedParts.length})</div>
                        {t.usedParts.map((p, idx) => (
                          <div key={idx} className="flex items-center justify-between text-xs">
                            <span>
                              {p.partCode} × {p.quantity}
                            </span>
                            <Lamp status={p.approvalStatus} />
                          </div>
                        ))}
                      </div>
                      {t.status !== 'COMPLETED' && (
                        <div className="mt-4 flex flex-wrap gap-2">
                          {t.status === 'PENDING' && (
                            <Button
                              secondary
                              onClick={async () => {
                                await api.startTask(t.taskId);
                                loadData(user);
                              }}
                            >
                              Start
                            </Button>
                          )}
                          {t.status === 'IN_PROGRESS' && (
                            <Button
                              secondary
                              onClick={async () => {
                                await api.completeTask(t.taskId);
                                loadData(user);
                              }}
                            >
                              Complete
                            </Button>
                          )}
                          <Button
                            secondary
                            onClick={() => {
                              setPartTaskId(t.taskId);
                              setPartCodeInput(parts[0]?.partCode || '');
                            }}
                          >
                            Request Part
                          </Button>
                        </div>
                      )}
                      {partTaskId === t.taskId && (
                        <form
                          className="mt-3 flex gap-2"
                          onSubmit={async (e) => {
                            e.preventDefault();
                            try {
                              await api.addTaskPart(t.taskId, partCodeInput, Number(partQtyInput));
                              setPartTaskId('');
                              setToast('Part requested — awaiting Inventory Manager approval');
                              loadData(user);
                            } catch (err) {
                              setToast(err instanceof Error ? err.message : 'Failed to request part');
                            }
                          }}
                        >
                          <select
                            value={partCodeInput}
                            onChange={(e) => setPartCodeInput(e.target.value)}
                            className="min-h-9 flex-1 border border-line bg-raised px-2 text-xs"
                          >
                            {parts.map((p) => (
                              <option key={p.partCode} value={p.partCode}>
                                {p.partCode} ({p.stockQuantity} avail)
                              </option>
                            ))}
                          </select>
                          <input
                            type="number"
                            min={1}
                            value={partQtyInput}
                            onChange={(e) => setPartQtyInput(e.target.value)}
                            className="min-h-9 w-16 border border-line bg-raised px-2 text-xs"
                          />
                          <Button type="submit">Request</Button>
                        </form>
                      )}
                    </div>
                  </Panel>
                ))}
            </div>
          </div>
        )}

        {page === 'Inventory' && (
          <Panel title="Parts Inventory" code={`${parts.length} ITEMS`}>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="h-11 bg-raised font-heading uppercase text-secondary">
                  <tr>
                    <th className="px-5">Code</th>
                    <th className="px-5">Name</th>
                    <th className="px-5">Price</th>
                    <th className="px-5">Stock</th>
                    <th className="px-5">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {parts
                    .filter((p) => `${p.partCode} ${p.partName}`.toLowerCase().includes(search.toLowerCase()))
                    .map((p) => (
                      <tr key={p.partCode} className="h-14 border-t border-line">
                        <td className="px-5 font-mono text-xs text-amber">{p.partCode}</td>
                        <td className="px-5">{p.partName}</td>
                        <td className="px-5 font-mono">{money(p.unitPrice)}</td>
                        <td className="px-5 font-mono">{p.stockQuantity}</td>
                        <td className="px-5">
                          <Lamp status={p.lowStock ? 'LOW STOCK' : 'IN STOCK'} />
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </Panel>
        )}

        {page === 'Part Approvals' && (
          <Panel title="Pending Part Requests" code={`${pendingPartRequests.length} PENDING`}>
            {pendingPartRequests.length === 0 ? (
              <div className="p-6 font-mono text-sm text-secondary">No pending part requests.</div>
            ) : (
              <div className="divide-y divide-line">
                {pendingPartRequests.map(({ task, part }) => (
                  <div key={`${task.taskId}-${part.usedPartId}`} className="flex flex-wrap items-center justify-between gap-4 p-5">
                    <div>
                      <div className="font-heading text-lg uppercase">{task.description}</div>
                      <div className="mt-1 font-mono text-xs text-secondary">
                        Part: <span className="text-amber">{part.partCode}</span> ({part.partName}) × {part.quantity} · Mechanic: {task.assignedMechanicName}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        onClick={async () => {
                          try {
                            await api.approveTaskPart(task.taskId, part.usedPartId!);
                            setToast('Part request approved and stock deducted');
                            loadData(user);
                          } catch (err) {
                            setToast(err instanceof Error ? err.message : 'Approval failed');
                          }
                        }}
                      >
                        Approve
                      </Button>
                      <Button
                        secondary
                        onClick={async () => {
                          try {
                            await api.rejectTaskPart(task.taskId, part.usedPartId!);
                            setToast('Part request rejected');
                            loadData(user);
                          } catch (err) {
                            setToast(err instanceof Error ? err.message : 'Rejection failed');
                          }
                        }}
                      >
                        Reject
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Panel>
        )}

        {page === 'Invoices' && user.role === 'MANAGER' && (
          <Panel title="Service Invoices" code={`${invoices.length} RECORDS`}>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="h-11 bg-raised font-heading uppercase text-secondary">
                  <tr>
                    <th className="px-5">Invoice</th>
                    <th className="px-5">Customer</th>
                    <th className="px-5">Plate</th>
                    <th className="px-5">Status</th>
                    <th className="px-5">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {invoices.map((i) => (
                    <tr key={i.invoiceId} className="h-14 border-t border-line">
                      <td className="px-5 font-mono text-xs text-amber">{i.invoiceId.slice(0, 8)}</td>
                      <td className="px-5">{i.customerName}</td>
                      <td className="px-5 font-mono text-xs">{i.licensePlate}</td>
                      <td className="px-5">
                        <Lamp status={i.paymentStatus} />
                      </td>
                      <td className="px-5 font-mono">{money(i.totalAmount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        )}
      </main>

      {toast && (
        <div role="status" className="fixed bottom-6 right-6 z-50 border border-line border-l-4 border-l-amber bg-raised px-6 py-4 text-sm text-cream">
          {toast}
        </div>
      )}
    </div>
  );

}
