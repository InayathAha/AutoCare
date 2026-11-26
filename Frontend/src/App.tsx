import { useEffect, useRef, useState, type ReactNode } from 'react';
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

const japanese: Record<string, string> = {
  Dashboard: 'ダッシュボード',
  Customers: '顧客',
  Employees: '従業員',
  'Task Board': '作業',
  Inventory: '在庫',
  Invoices: '請求書',
  Receipt: '領収書',
  Login: 'ログイン',
  'Create Admin': '管理者登録',
};

function navForRole(role: Role): string[] {
  if (role === 'MECHANIC') return ['Dashboard', 'Task Board'];
  if (role === 'INVENTORY_MANAGER') return ['Inventory'];
  return ['Dashboard', 'Customers', 'Employees', 'Task Board', 'Inventory', 'Invoices'];
}

function Icon({ kind = 0, size = 20 }: { kind?: number; size?: number }) {
  const paths = [
    'M3 16a9 9 0 1 1 18 0M6 16h12M12 13l5-6M5 20h14',
    'M16 21v-3a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v3M9.5 10a4 4 0 1 0 0-8 4 4 0 0 0 0 8M17 3a4 4 0 0 1 0 8M21 21v-3a4 4 0 0 0-3-4',
    'M9 3h6l1 4 4 1v7l-4 1-1 5H9l-1-5-4-1V8l4-1 1-4M9 12h6',
    'M14 3a6 6 0 0 0-7 7L2 18l4 4 8-8a6 6 0 0 0 7-7l-4 4-4-4 4-4Z',
    'M3 7l9-5 9 5v11l-9 4-9-4V7Zm0 0 9 5 9-5M12 12v10',
    'M6 2h12v20l-3-2-3 2-3-2-3 2V2Zm3 5h6M9 11h6M9 15h4',
  ];
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="square" strokeLinejoin="miter" aria-hidden="true">
      <path d={paths[kind % 6]} />
    </svg>
  );
}

function Lamp({ color = 'bg-ok' }: { color?: string }) {
  return <span className={`inline-block h-1.5 w-1.5 shrink-0 ${color} shadow-[0_0_6px_currentColor]`} />;
}

function Button({
  children,
  onClick,
  primary = false,
  type = 'button',
}: {
  children: ReactNode;
  onClick?: () => void;
  primary?: boolean;
  type?: 'button' | 'submit';
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      className={`min-h-11 border px-4 font-display text-base font-semibold uppercase tracking-widest flex items-center justify-center gap-2 ${
        primary ? 'border-amber bg-amber text-[#0b0b0d] hover:bg-[#ffc344]' : 'border-line bg-raised text-ink hover:bg-[#24242b]'
      }`}
    >
      {children}
    </button>
  );
}

function Panel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <section
      className={`relative min-w-0 border border-line bg-panel [background-image:linear-gradient(rgba(255,176,0,0.025)_1px,transparent_1px),linear-gradient(90deg,rgba(255,176,0,0.025)_1px,transparent_1px)] [background-size:8px_8px] ${className}`}
    >
      <span aria-hidden="true" className="pointer-events-none absolute -left-px -top-px h-2 w-2 border-l border-t border-muted" />
      <span aria-hidden="true" className="pointer-events-none absolute -bottom-px -right-px h-2 w-2 border-b border-r border-muted" />
      <span aria-hidden="true" className="pointer-events-none absolute -right-px -top-px h-2.5 w-2.5 bg-base [clip-path:polygon(0_0,100%_0,100%_100%)]" />
      {children}
    </section>
  );
}

function Badge({ status }: { status: string }) {
  const s = status.replace('_', ' ');
  const color =
    s === 'COMPLETED' || s === 'PAID' || s === 'IN STOCK' || s === 'ACTIVE'
      ? 'text-ok'
      : s === 'IN PROGRESS'
        ? 'text-teal'
        : s === 'LOW STOCK' || s === 'ISSUED'
          ? 'text-[#ff9a50]'
          : 'text-muted';
  return (
    <span className={`inline-flex items-center gap-2 whitespace-nowrap border border-current/25 bg-current/5 px-2 py-1 font-display text-xs font-semibold tracking-widest ${color}`}>
      <span className="h-1 w-1 bg-current" />
      {s}
    </span>
  );
}

function Image({ name, className = '' }: { name: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  return failed ? (
    <div className={`bg-panel ${className}`}>AUTOCARE / IMAGE UNAVAILABLE</div>
  ) : (
    <img src={`/images/${name}.jpg`} alt="Classic sports car in a workshop" className={className} onError={() => setFailed(true)} />
  );
}

function Gauge({ value = 75, label = 'WORKSHOP CAPACITY' }: { value?: number; label?: string }) {
  return (
    <div className="relative mx-auto w-52 pt-2 text-center">
      <svg viewBox="0 0 220 135" className="w-full" aria-label={`${label}: ${value}%`}>
        <path d="M25 111a85 85 0 0 1 170 0" fill="none" stroke="#2a2a32" strokeWidth="15" />
        <path d="M25 111a85 85 0 0 1 170 0" fill="none" stroke="#ffb000" strokeWidth="15" pathLength="100" strokeDasharray={`${value} 100`} />
        {Array.from({ length: 21 }, (_, i) => {
          const a = ((i * 9 - 180) * Math.PI) / 180;
          return (
            <line
              key={i}
              x1={110 + Math.cos(a) * 69}
              y1={111 + Math.sin(a) * 69}
              x2={110 + Math.cos(a) * (i % 5 === 0 ? 57 : 64)}
              y2={111 + Math.sin(a) * (i % 5 === 0 ? 57 : 64)}
              stroke="#a8a59b"
              strokeWidth="1"
            />
          );
        })}
        <text x="110" y="108" textAnchor="middle" fill="#ffb000" fontFamily="IBM Plex Mono" fontSize="36">
          {value}
          <tspan fontSize="17">%</tspan>
        </text>
        <text x="16" y="132" fill="#a8a59b" fontSize="10" fontFamily="IBM Plex Mono">
          0
        </text>
        <text x="180" y="132" fill="#a8a59b" fontSize="10" fontFamily="IBM Plex Mono">
          100
        </text>
      </svg>
      <p className="font-display text-sm tracking-[.16em] text-muted">{label}</p>
    </div>
  );
}

function Modal({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const old = document.activeElement as HTMLElement;
    ref.current?.focus();
    return () => old?.focus();
  }, []);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-5" onClick={close}>
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onKeyDown={(e) => {
          if (e.key === 'Escape') close();
        }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg border border-amber bg-panel p-6"
      >
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-2xl">{title}</h2>
          <button aria-label="Close dialog" className="h-11 w-11 border border-line text-xl" onClick={close}>
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [create, setCreate] = useState(false);
  const [loginName, setLoginName] = useState('');
  const [loginPhone, setLoginPhone] = useState('');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  const [page, setPage] = useState('Dashboard');
  const [time, setTime] = useState(new Date());
  const [menu, setMenu] = useState(false);
  const [modal, setModal] = useState('');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('ALL');
  const [toast, setToast] = useState('');

  const [customers, setCustomers] = useState<CustomerDto[]>([]);
  const [employees, setEmployees] = useState<EmployeeDto[]>([]);
  const [tasks, setTasks] = useState<TaskDto[]>([]);
  const [parts, setParts] = useState<InventoryItemDto[]>([]);
  const [invoices, setInvoices] = useState<InvoiceSummaryDto[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerDto | null>(null);
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceSummaryDto | null>(null);
  const [restockTarget, setRestockTarget] = useState<InventoryItemDto | null>(null);

  // Modal form states
  const [fName, setFName] = useState('');
  const [fPhone, setFPhone] = useState('');
  const [fEmail, setFEmail] = useState('');
  const [fPass, setFPass] = useState('');
  const [fRole, setFRole] = useState<Role>('MECHANIC');
  const [fSalary, setFSalary] = useState('2200');
  const [fSpec, setFSpec] = useState('General');
  const [fDesc, setFDesc] = useState('');
  const [fMechId, setFMechId] = useState('');
  const [fInvId, setFInvId] = useState('');
  const [fPartCode, setFPartCode] = useState('');
  const [fPartName, setFPartName] = useState('');
  const [fPrice, setFPrice] = useState('25');
  const [fQty, setFQty] = useState('10');
  const [fThresh, setFThresh] = useState('5');
  const [fCustId, setFCustId] = useState('');
  const [fPlate, setFPlate] = useState('');

  useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (toast) {
      const id = setTimeout(() => setToast(''), 4000);
      return () => clearTimeout(id);
    }
  }, [toast]);

  useEffect(() => {
    api
      .me()
      .then((u) => {
        setUser(u);
        setPage(navForRole(u.role)[0]);
      })
      .catch(() => {
        api
          .setupStatus()
          .then((s) => setCreate(s.needsAdminSetup))
          .catch(() => {});
      })
      .finally(() => setAuthChecked(true));
  }, []);

  async function refreshAll(u: AuthUser) {
    try {
      if (u.role === 'MANAGER') {
        const [c, e, t, p, inv] = await Promise.all([
          api.listCustomers().catch(() => []),
          api.listEmployees().catch(() => []),
          api.listTasks().catch(() => []),
          api.listInventory().catch(() => []),
          api.listInvoices().catch(() => []),
        ]);
        setCustomers(c);
        setEmployees(e);
        setTasks(t);
        setParts(p);
        setInvoices(inv);
      } else if (u.role === 'MECHANIC') {
        const [t, p] = await Promise.all([api.listTasks().catch(() => []), api.listInventory().catch(() => [])]);
        setTasks(t);
        setParts(p);
      } else {
        const p = await api.listInventory().catch(() => []);
        setParts(p);
      }
    } catch {
      setToast('Failed to load workshop data');
    }
  }

  useEffect(() => {
    if (user) refreshAll(user);
  }, [user]);

  async function handleAuth(e: React.FormEvent) {
    e.preventDefault();
    setLoginError('');
    try {
      const u = create
        ? await api.setupAdmin({ name: loginName, email: loginEmail, phone: loginPhone, password: loginPassword })
        : await api.login(loginEmail, loginPassword);
      setCreate(false);
      setUser(u);
      setPage(navForRole(u.role)[0]);
      setToast(`Welcome, ${u.name}`);
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Authentication failed');
    }
  }

  async function handleLogout() {
    await api.logout().catch(() => {});
    setUser(null);
    setMenu(false);
    setCustomers([]);
    setEmployees([]);
    setTasks([]);
    setParts([]);
    setInvoices([]);
  }

  function go(p: string) {
    setPage(p);
    setMenu(false);
    setQuery('');
    setFilter('ALL');
  }

  if (!authChecked) {
    return <div className="flex min-h-screen items-center justify-center bg-base font-mono text-ink">CONNECTING TO AUTOCARE...</div>;
  }

  const inputClass = 'h-11 w-full border border-line bg-base px-3 text-sm text-ink focus:border-amber outline-none';

  if (!user) {
    return (
      <main className="relative flex min-h-[100dvh] items-center justify-end p-6 lg:p-24">
        <Image name="A" className="absolute inset-0 h-full w-full object-cover" />
        <div className="relative w-full max-w-md border border-line bg-panel p-9">
          <div className="mb-10 font-display text-3xl font-bold italic">
            AUTO<span className="text-amber">CARE</span>
          </div>
          <h1 className="text-[40px]">{create ? 'Create Admin' : 'Login'}</h1>
          <p className="mb-6 text-muted">{create ? japanese['Create Admin'] : japanese.Login}</p>
          <p className="mb-6 text-sm text-muted">Workshop control. Precision from the start.</p>
          <form onSubmit={handleAuth} className="space-y-4">
            {create && (
              <>
                <label className="block">
                  Full name
                  <input className={`${inputClass} mt-2`} value={loginName} onChange={(e) => setLoginName(e.target.value)} required />
                </label>
                <label className="block">
                  Phone
                  <input className={`${inputClass} mt-2`} value={loginPhone} onChange={(e) => setLoginPhone(e.target.value)} required />
                </label>
              </>
            )}
            <label className="block">
              Email
              <input className={`${inputClass} mt-2`} type="email" value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} required />
            </label>
            <label className="block">
              Password
              <input className={`${inputClass} mt-2`} type="password" minLength={6} value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)} required />
            </label>
            {loginError && <p className="border-l-2 border-error bg-error/10 p-3 text-sm text-ink">{loginError}</p>}
            <Button primary type="submit">
              {create ? 'Create admin' : 'Start engine'} →
            </Button>
          </form>
          <button
            type="button"
            className="mt-6 min-h-11 text-sm text-amber underline"
            onClick={() => {
              setLoginError('');
              setCreate(!create);
            }}
          >
            {create ? 'Back to login' : 'Create admin'}
          </button>
        </div>
      </main>
    );
  }

  const nav = navForRole(user.role);
  const completed = tasks.filter((t) => t.status === 'COMPLETED').length;
  const active = tasks.filter((t) => t.status === 'IN_PROGRESS').length;
  const lowStockCount = parts.filter((p) => p.lowStock).length;
  const totalRevenue = invoices.filter((i) => i.paymentStatus === 'PAID').reduce((a, i) => a + i.totalAmount, 0);
  const date = time.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase();
  const image = ['Dashboard', 'Customer Detail'].includes(page) ? 'A' : ['Inventory', 'Invoices'].includes(page) ? 'C' : page === 'Receipt' ? 'D' : 'B';
  const initials = user.name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const heading = (
    <div>
      <h1 className="font-display text-[40px] font-semibold leading-none tracking-[.05em]">{page}</h1>
      {japanese[page] && (
        <p className="mt-2 text-sm text-muted" style={{ fontFamily: 'Noto Sans JP' }}>
          {japanese[page]}
        </p>
      )}
    </div>
  );

  return (
    <div className="min-h-screen pb-9">
      <header className="border-b border-line bg-panel">
        <div className="flex min-h-16 items-center px-5 lg:px-9 gap-7">
          <button onClick={() => go(nav[0])} className="flex shrink-0 items-center gap-2.5 text-amber" aria-label="AutoCare dashboard">
            <span className="flex h-8 w-8 items-center justify-center border-2 border-amber -skew-x-12">
              <Icon size={23} />
            </span>
            <span className="font-display text-[29px] font-bold italic tracking-wide text-ink">
              AUTO<span className="text-amber">CARE</span>
            </span>
          </button>
          <nav aria-label="Main navigation" className="hidden self-stretch lg:flex flex-1">
            {nav.map((n, i) => (
              <button
                key={n}
                onClick={() => go(n)}
                className={`relative flex items-center gap-2 px-4 font-display text-base font-medium uppercase tracking-wider ${
                  page === n ? 'bg-amber/5 text-amber' : 'text-muted hover:bg-raised hover:text-ink'
                }`}
              >
                <Icon kind={i} size={16} />
                {n}
                {page === n && <span className="absolute inset-x-3 bottom-0 h-0.5 bg-amber shadow-[0_0_10px_#ffb000]" />}
              </button>
            ))}
          </nav>
          <div className="relative ml-auto shrink-0">
            <button onClick={() => setMenu(!menu)} aria-expanded={menu} className="flex items-center gap-3 py-2">
              <span className="border border-line bg-raised px-2.5 py-2 font-mono text-sm">{initials}</span>
              <span className="hidden text-left sm:block">
                <span className="block text-sm">{user.name}</span>
                <span className="flex items-center gap-1.5 font-display text-xs tracking-widest text-muted">
                  <Lamp />
                  {user.role}
                </span>
              </span>
              <span className="text-muted">⌄</span>
            </button>
            {menu && (
              <div className="absolute right-0 top-full z-30 w-48 border border-line bg-raised p-1">
                <button className="block min-h-11 w-full px-4 text-left hover:bg-panel" onClick={handleLogout}>
                  Sign out
                </button>
              </div>
            )}
          </div>
        </div>
        <nav className="flex overflow-x-auto border-t border-line lg:hidden">
          {nav.map((n, i) => (
            <button
              key={n}
              onClick={() => go(n)}
              className={`flex min-h-12 shrink-0 items-center gap-2 border-b-2 px-4 font-display uppercase tracking-wider ${
                page === n ? 'border-amber text-amber' : 'border-transparent text-muted'
              }`}
            >
              <Icon kind={i} size={16} />
              {n}
            </button>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-[1600px] px-5 py-7 lg:px-9">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <span className="mt-1 h-11 w-1 bg-amber" />
            {heading}
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden border border-line px-3 py-2 font-mono text-xs text-muted sm:block">{date}</span>
            {user.role === 'MANAGER' && !['Receipt', 'Customer Detail'].includes(page) && (
              <Button
                primary
                onClick={() =>
                  setModal(
                    page === 'Customers'
                      ? 'Add customer'
                      : page === 'Employees'
                        ? 'Add employee'
                        : page === 'Inventory'
                          ? 'Add part'
                          : page === 'Invoices'
                            ? 'Create invoice'
                            : 'New work order'
                  )
                }
              >
                ＋ {page === 'Customers' ? 'Add customer' : page === 'Employees' ? 'Add employee' : page === 'Inventory' ? 'Add part' : page === 'Invoices' ? 'Create invoice' : 'New work order'}
              </Button>
            )}
          </div>
        </div>

        {page === 'Dashboard' ? (
          <>
            <div className="mb-5 grid gap-5 lg:grid-cols-[1fr_340px]">
              <section className="relative min-h-[235px] overflow-hidden border border-line bg-panel">
                <Image name="A" className="absolute inset-0 h-full w-full object-cover object-[center_59%]" />
                <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/20 to-transparent" />
                <div className="relative p-6">
                  <p className="mb-2 flex items-center gap-2 font-mono text-xs tracking-widest text-amber">
                    <Lamp color="bg-amber" /> WORKSHOP CONTROL / 01
                  </p>
                  <h2 className="text-[34px] font-semibold leading-tight">
                    Precision in every job.
                    <br />
                    Control in every detail.
                  </h2>
                  <p className="mt-3 text-sm text-[#d1cec5]">Welcome back, {user.name}. Your workshop is ready.</p>
                  <div className="mt-6 flex items-center gap-2 font-mono text-xs text-ink">
                    <Lamp /> ALL SYSTEMS OPERATIONAL <span className="ml-3 text-muted">LOCAL BACKEND</span>
                  </div>
                </div>
                <span className="absolute bottom-4 right-5 font-display text-sm tracking-[.2em] text-[#d1cec5]">BUILT TO KEEP YOU MOVING.</span>
              </section>
              <Panel className="p-4">
                <div className="flex justify-between">
                  <h2 className="text-lg font-semibold">Workshop load</h2>
                  <Icon size={17} />
                </div>
                <Gauge value={Math.min(100, Math.round((active / 4) * 100) + 25)} />
                <div className="mt-3 flex justify-between border-t border-line pt-3 font-mono text-xs">
                  <span className="text-muted">ACTIVE TASKS</span>
                  <span className="text-amber">
                    {String(active).padStart(2, '0')} <span className="text-muted">/ {String(tasks.length).padStart(2, '0')}</span>
                  </span>
                </div>
              </Panel>
            </div>

            <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
              {[
                ['Active work orders', String(tasks.filter((t) => t.status !== 'COMPLETED').length).padStart(2, '0'), 'In workshop queue', 3, 'text-amber'],
                ['Completed tasks', String(completed).padStart(2, '0'), 'Total completed', 0, 'text-ok'],
                ['Paid revenue', `$${totalRevenue.toFixed(2)}`, 'Settled invoices', 5, 'text-amber'],
                ['Parts low on stock', String(lowStockCount).padStart(2, '0'), lowStockCount > 0 ? 'Requires attention' : 'Stock healthy', 4, 'text-[#ff9a50]'],
              ].map(([title, value, sub, icon, color]) => (
                <Panel key={String(title)} className="overflow-hidden p-5">
                  <div className="mb-3 flex items-center justify-between text-muted">
                    <h2 className="text-base font-medium">{title}</h2>
                    <Icon kind={Number(icon)} size={19} />
                  </div>
                  <div className="flex items-end justify-between gap-2">
                    <span className={`font-mono text-[35px] font-medium leading-none ${color}`}>{value}</span>
                  </div>
                  <p className={`mt-4 text-xs font-mono ${Number(icon) === 4 && lowStockCount > 0 ? 'text-[#ff9a50]' : 'text-muted'}`}>{sub}</p>
                </Panel>
              ))}
            </div>

            <Panel>
              <div className="flex items-center justify-between border-b border-line px-5 py-4">
                <h2 className="flex items-center gap-2 text-xl font-semibold">
                  <Icon kind={3} /> Work orders <span className="ml-1 font-mono text-xs text-muted">/ {String(tasks.length).padStart(2, '0')}</span>
                </h2>
                <button className="min-h-11 font-display text-sm tracking-widest text-amber" onClick={() => go('Task Board')}>
                  VIEW BOARD ↗
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-raised font-display text-sm uppercase tracking-wider text-muted">
                    <tr>
                      <th className="px-5 py-3">Task</th>
                      <th className="px-5 py-3">Mechanic</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tasks.slice(0, 6).map((t) => (
                      <tr key={t.taskId} className="border-t border-line">
                        <td className="px-5 py-3">{t.description}</td>
                        <td className="px-5 py-3 text-muted">{t.assignedMechanicName}</td>
                        <td className="px-5 py-3">
                          <Badge status={t.status} />
                        </td>
                        <td className="px-5 py-3 font-mono">${t.totalTaskCost.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
          </>
        ) : (
          <>
            <div className="relative mb-6 h-36 overflow-hidden border border-line">
              <Image name={image} className="h-full w-full object-cover object-center" />
              <div className="absolute inset-0 bg-gradient-to-r from-black/80 to-transparent" />
              <div className="absolute bottom-5 left-6">
                <p className="font-mono text-xs tracking-widest text-amber">AUTOCARE / WORKSHOP CONTROL</p>
                <p className="mt-2 font-display text-2xl uppercase tracking-wider">Precision from start to finish.</p>
              </div>
            </div>

            {['Customers', 'Employees', 'Inventory', 'Invoices'].includes(page) && (
              <div className="mb-5 flex flex-wrap gap-3">
                <input
                  aria-label={`Search ${page}`}
                  placeholder={`Search ${page.toLowerCase()}…`}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className={`${inputClass} max-w-md`}
                />
              </div>
            )}

            {page === 'Customers' && (
              <Panel>
                <div className="grid gap-px bg-line md:grid-cols-2 xl:grid-cols-3">
                  {customers
                    .filter((c) => c.name.toLowerCase().includes(query.toLowerCase()) || c.email.toLowerCase().includes(query.toLowerCase()))
                    .map((c) => (
                      <button
                        key={c.id}
                        onClick={() => {
                          setSelectedCustomer(c);
                          go('Customer Detail');
                        }}
                        className="bg-panel p-6 text-left hover:bg-raised"
                      >
                        <div className="mb-5 flex items-center justify-between">
                          <span className="border border-line bg-raised p-3 font-mono text-amber">
                            {c.name
                              .split(' ')
                              .map((n) => n[0])
                              .join('')
                              .slice(0, 2)}
                          </span>
                          <Badge status="ACTIVE" />
                        </div>
                        <h2 className="text-2xl">{c.name}</h2>
                        <p className="mt-2 text-sm text-muted">{c.email}</p>
                        <div className="mt-5 flex justify-between border-t border-line pt-4 font-mono text-sm">
                          <span>{c.phone}</span>
                          <span className="text-amber">{c.loyaltyPoints} PTS ↗</span>
                        </div>
                      </button>
                    ))}
                </div>
              </Panel>
            )}

            {page === 'Customer Detail' && selectedCustomer && (
              <Panel className="p-6">
                <h2 className="text-3xl">{selectedCustomer.name}</h2>
                <p className="mt-2 font-mono text-sm text-muted">{selectedCustomer.email}</p>
                <p className="mt-1 font-mono text-sm text-amber">{selectedCustomer.phone}</p>
                <p className="mt-4 font-mono text-sm">Loyalty Points: {selectedCustomer.loyaltyPoints}</p>
                <div className="mt-6">
                  <Button onClick={() => go('Customers')}>← Customers</Button>
                </div>
              </Panel>
            )}

            {page === 'Employees' && (
              <div className="grid gap-5 md:grid-cols-3">
                {employees
                  .filter((e) => e.name.toLowerCase().includes(query.toLowerCase()))
                  .map((e) => (
                    <Panel key={e.id} className="p-6">
                      <div className="mb-5 flex items-center justify-between">
                        <span className="border border-line p-4 font-mono text-2xl text-amber">
                          {e.name
                            .split(' ')
                            .map((v) => v[0])
                            .join('')
                            .slice(0, 2)}
                        </span>
                        <Badge status="ACTIVE" />
                      </div>
                      <h2 className="text-3xl">{e.name}</h2>
                      <p className="mt-2 text-muted">{e.type}</p>
                      <p className="mt-6 border-t border-line pt-4 font-mono text-sm">Monthly: ${e.monthlySalary.toFixed(2)}</p>
                    </Panel>
                  ))}
              </div>
            )}

            {page === 'Task Board' && (
              <div className="grid gap-5 lg:grid-cols-3">
                {(['PENDING', 'IN_PROGRESS', 'COMPLETED'] as const).map((s) => (
                  <Panel key={s} className="p-4">
                    <div className="mb-5 flex justify-between">
                      <h2 className="text-xl">{s.replace('_', ' ')}</h2>
                      <span className="font-mono text-amber">{tasks.filter((t) => t.status === s).length.toString().padStart(2, '0')}</span>
                    </div>
                    {tasks
                      .filter((t) => t.status === s)
                      .map((t) => (
                        <div className="mb-3 border border-line bg-raised p-4" key={t.taskId}>
                          <div className="flex justify-between font-mono text-xs text-amber">
                            <span>{t.taskId.slice(0, 8)}</span>
                            <span>${t.totalTaskCost.toFixed(2)}</span>
                          </div>
                          <h3 className="mt-3 text-lg">{t.description}</h3>
                          <p className="mt-2 text-sm text-muted">{t.assignedMechanicName}</p>
                          <div className="mt-4 flex gap-2 border-t border-line pt-3">
                            {t.status === 'PENDING' && (
                              <Button
                                onClick={async () => {
                                  await api.startTask(t.taskId);
                                  refreshAll(user);
                                }}
                              >
                                Start
                              </Button>
                            )}
                            {t.status === 'IN_PROGRESS' && (
                              <Button
                                primary
                                onClick={async () => {
                                  await api.completeTask(t.taskId);
                                  refreshAll(user);
                                }}
                              >
                                Complete
                              </Button>
                            )}
                          </div>
                        </div>
                      ))}
                  </Panel>
                ))}
              </div>
            )}

            {page === 'Inventory' && (
              <Panel>
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead className="bg-raised font-display text-sm uppercase tracking-wider text-muted">
                      <tr>
                        {['Part / code', 'Stock', 'Unit price', 'Status', ''].map((n, i) => (
                          <th key={i} className="px-5 py-4 font-medium">
                            {n}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {parts
                        .filter((p) => `${p.partName} ${p.partCode}`.toLowerCase().includes(query.toLowerCase()))
                        .map((p) => (
                          <tr key={p.partCode} className="border-t border-line">
                            <td className="px-5 py-4">
                              {p.partName}
                              <p className="mt-1 font-mono text-xs text-muted">{p.partCode}</p>
                            </td>
                            <td className="px-5 font-mono">{p.stockQuantity}</td>
                            <td className="px-5 font-mono">${p.unitPrice.toFixed(2)}</td>
                            <td className="px-5">
                              <Badge status={p.lowStock ? 'LOW STOCK' : 'IN STOCK'} />
                            </td>
                            <td className="px-5">
                              <Button
                                onClick={() => {
                                  setRestockTarget(p);
                                  setFQty('10');
                                  setModal('Reorder');
                                }}
                              >
                                Reorder
                              </Button>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </Panel>
            )}

            {page === 'Invoices' && (
              <Panel>
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead className="bg-raised text-muted">
                      <tr>
                        {['Invoice', 'Customer', 'Vehicle', 'Amount', 'Status', ''].map((v, i) => (
                          <th key={i} className="px-5 py-4 font-display text-sm font-medium uppercase tracking-wider">
                            {v}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {invoices
                        .filter((inv) => `${inv.customerName} ${inv.licensePlate}`.toLowerCase().includes(query.toLowerCase()))
                        .map((inv) => (
                          <tr className="border-t border-line" key={inv.invoiceId}>
                            <td className="p-5 font-mono text-sm text-amber">{inv.invoiceId.slice(0, 8)}</td>
                            <td className="p-5">{inv.customerName}</td>
                            <td className="p-5 font-mono text-sm text-muted">{inv.licensePlate}</td>
                            <td className="p-5 font-mono">${inv.totalAmount.toFixed(2)}</td>
                            <td className="p-5">
                              <Badge status={inv.paymentStatus} />
                            </td>
                            <td className="p-5 flex gap-2">
                              {inv.paymentStatus === 'ISSUED' && (
                                <Button
                                  primary
                                  onClick={async () => {
                                    await api.payInvoice(inv.invoiceId);
                                    refreshAll(user);
                                  }}
                                >
                                  Pay
                                </Button>
                              )}
                              <Button
                                onClick={() => {
                                  setSelectedInvoice(inv);
                                  go('Receipt');
                                }}
                              >
                                View ↗
                              </Button>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </Panel>
            )}

            {page === 'Receipt' && selectedInvoice && (
              <Panel className="mx-auto max-w-2xl p-8">
                <div className="flex justify-between">
                  <h2 className="text-3xl italic text-amber">AutoCare</h2>
                  <Badge status={selectedInvoice.paymentStatus} />
                </div>
                <p className="mt-4 font-mono text-sm text-muted">
                  {date} / {selectedInvoice.invoiceId}
                </p>
                <div className="my-8 border-y border-line py-5">
                  <p className="text-muted">Billed to</p>
                  <h3 className="mt-2 text-2xl">{selectedInvoice.customerName}</h3>
                  <p className="mt-2 font-mono">{selectedInvoice.licensePlate}</p>
                </div>
                <div className="my-8 flex justify-between border-t border-line pt-6 text-amber">
                  <h3 className="text-2xl">Total</h3>
                  <span className="font-mono text-3xl">${selectedInvoice.totalAmount.toFixed(2)}</span>
                </div>
                <div className="flex gap-3">
                  <Button onClick={() => window.print()}>Print receipt</Button>
                  <Button onClick={() => go('Invoices')}>← Invoices</Button>
                </div>
              </Panel>
            )}
          </>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-4 text-muted">
          <span className="font-display text-xs uppercase tracking-[.2em]">Precision service. Timeless performance.</span>
          <span className="font-mono text-xs">AC / CONTROL SYSTEM V.2.0</span>
        </div>
      </main>

      {modal && (
        <Modal title={modal} close={() => setModal('')}>
          <form
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                if (modal === 'Add customer') {
                  await api.createCustomer({ name: fName, phone: fPhone, email: fEmail });
                } else if (modal === 'Add employee') {
                  await api.createEmployee({
                    type: fRole,
                    name: fName,
                    phone: fPhone,
                    email: fEmail,
                    baseSalary: Number(fSalary),
                    password: fPass,
                    specialization: fRole === 'MECHANIC' ? fSpec : undefined,
                  });
                } else if (modal === 'Add part') {
                  await api.createInventoryItem({
                    partCode: fPartCode,
                    partName: fPartName,
                    unitPrice: Number(fPrice),
                    stockQuantity: Number(fQty),
                    reorderThreshold: Number(fThresh),
                  });
                } else if (modal === 'Reorder' && restockTarget) {
                  await api.restockInventoryItem(restockTarget.partCode, Number(fQty));
                } else if (modal === 'Create invoice') {
                  await api.createInvoice({ customerId: fCustId, licensePlate: fPlate, taxRate: 8 });
                } else if (modal === 'New work order') {
                  await api.createTask(fInvId, { description: fDesc, assignedMechanicId: fMechId });
                }
                setModal('');
                setToast(`${modal} saved`);
                refreshAll(user);
              } catch (err) {
                setToast(err instanceof Error ? err.message : 'Action failed');
              }
            }}
          >
            {(modal === 'Add customer' || modal === 'Add employee') && (
              <>
                <input className={inputClass} placeholder="Full name" value={fName} onChange={(e) => setFName(e.target.value)} required />
                <input className={inputClass} placeholder="Phone" value={fPhone} onChange={(e) => setFPhone(e.target.value)} required />
                <input className={inputClass} type="email" placeholder="Email" value={fEmail} onChange={(e) => setFEmail(e.target.value)} required />
              </>
            )}
            {modal === 'Add employee' && (
              <>
                <select className={inputClass} value={fRole} onChange={(e) => setFRole(e.target.value as Role)}>
                  <option value="MECHANIC">MECHANIC</option>
                  <option value="INVENTORY_MANAGER">INVENTORY_MANAGER</option>
                  <option value="MANAGER">MANAGER</option>
                </select>
                <input className={inputClass} type="number" placeholder="Base salary" value={fSalary} onChange={(e) => setFSalary(e.target.value)} required />
                <input className={inputClass} type="password" placeholder="Password" value={fPass} onChange={(e) => setFPass(e.target.value)} required />
              </>
            )}
            {modal === 'Add part' && (
              <>
                <input className={inputClass} placeholder="Part code" value={fPartCode} onChange={(e) => setFPartCode(e.target.value)} required />
                <input className={inputClass} placeholder="Part name" value={fPartName} onChange={(e) => setFPartName(e.target.value)} required />
                <input className={inputClass} type="number" placeholder="Unit price" value={fPrice} onChange={(e) => setFPrice(e.target.value)} required />
                <input className={inputClass} type="number" placeholder="Initial stock" value={fQty} onChange={(e) => setFQty(e.target.value)} required />
                <input className={inputClass} type="number" placeholder="Reorder threshold" value={fThresh} onChange={(e) => setFThresh(e.target.value)} required />
              </>
            )}
            {modal === 'Reorder' && (
              <input className={inputClass} type="number" placeholder="Quantity to add" value={fQty} onChange={(e) => setFQty(e.target.value)} required />
            )}
            {modal === 'Create invoice' && (
              <>
                <select className={inputClass} value={fCustId} onChange={(e) => setFCustId(e.target.value)} required>
                  <option value="">Select customer</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <input className={inputClass} placeholder="License plate" value={fPlate} onChange={(e) => setFPlate(e.target.value)} required />
              </>
            )}
            {modal === 'New work order' && (
              <>
                <select className={inputClass} value={fInvId} onChange={(e) => setFInvId(e.target.value)} required>
                  <option value="">Select open invoice</option>
                  {invoices
                    .filter((i) => i.paymentStatus === 'ISSUED')
                    .map((i) => (
                      <option key={i.invoiceId} value={i.invoiceId}>
                        {i.licensePlate} · {i.customerName}
                      </option>
                    ))}
                </select>
                <select className={inputClass} value={fMechId} onChange={(e) => setFMechId(e.target.value)} required>
                  <option value="">Select mechanic</option>
                  {employees
                    .filter((e) => e.type === 'MECHANIC')
                    .map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                </select>
                <input className={inputClass} placeholder="Task description" value={fDesc} onChange={(e) => setFDesc(e.target.value)} required />
              </>
            )}
            <Button primary type="submit">
              Save
            </Button>
          </form>
        </Modal>
      )}

      {toast && (
        <div role="status" className="fixed bottom-5 right-5 z-50 border border-amber bg-panel px-5 py-3 font-mono text-xs text-ink shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
