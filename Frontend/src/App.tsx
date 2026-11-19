import { useEffect, useMemo, useRef, useState, type ReactNode } from "react"

type Page = "design" | "dashboard" | "customers" | "customer" | "employees" | "tasks" | "inventory" | "invoices" | "invoice" | "receipt" | "states" | "flow"

type IconName = "grid" | "dashboard" | "people" | "person" | "wrench" | "tasks" | "box" | "invoice" | "receipt" | "warning" | "flow" | "search" | "plus" | "chevron" | "car" | "star" | "clock" | "lock" | "print" | "download" | "check" | "more" | "filter" | "bell" | "gear" | "arrow" | "x" | "moon"

const iconPaths: Record<IconName, ReactNode> = {
  grid: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="2" />
      <rect x="14" y="3" width="7" height="7" rx="2" />
      <rect x="3" y="14" width="7" height="7" rx="2" />
      <rect x="14" y="14" width="7" height="7" rx="2" />
    </>
  ),
  dashboard: (
    <>
      <path d="M4 13a8 8 0 1 1 16 0" />
      <path d="m12 13 4-4" />
      <path d="M5 19h14" />
    </>
  ),
  people: (
    <>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
    </>
  ),
  person: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </>
  ),
  wrench: (
    <path d="M14.7 6.3a4 4 0 0 0-5-5L12 3.6 9.6 6 7.3 3.7a4 4 0 0 0 5 5l-8.6 8.6a2.1 2.1 0 1 0 3 3z" />
  ),
  tasks: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="3" />
      <path d="m8 12 2 2 5-5M8 18h8" />
    </>
  ),
  box: (
    <>
      <path d="m21 8-9-5-9 5 9 5z" />
      <path d="m3 8 9 5 9-5v8l-9 5-9-5z" />
      <path d="M12 13v8" />
    </>
  ),
  invoice: (
    <>
      <path d="M6 2h9l4 4v16l-3-2-4 2-4-2-3 2V3a1 1 0 0 1 1-1z" />
      <path d="M9 9h6M9 13h6M9 17h3" />
    </>
  ),
  receipt: (
    <>
      <path d="M5 3h14v18l-3-2-4 2-4-2-3 2z" />
      <path d="M8 8h8M8 12h8M8 16h5" />
    </>
  ),
  warning: (
    <>
      <path d="M10.3 3.7 2.6 17a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 3.7a2 2 0 0 0-3.4 0z" />
      <path d="M12 9v4M12 17h.01" />
    </>
  ),
  flow: (
    <>
      <circle cx="5" cy="5" r="3" />
      <circle cx="19" cy="19" r="3" />
      <path d="M8 5h4a4 4 0 0 1 4 4v6M16 19h-4a4 4 0 0 1-4-4V9" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-4-4" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  chevron: <path d="m9 18 6-6-6-6" />,
  car: (
    <>
      <path d="m5 11 2-5h10l2 5" />
      <rect x="3" y="10" width="18" height="8" rx="2" />
      <circle cx="7" cy="18" r="2" />
      <circle cx="17" cy="18" r="2" />
    </>
  ),
  star: (
    <path d="m12 2 3 6 6.5 1-4.7 4.6 1.1 6.4-5.9-3.1L6.1 20l1.1-6.4L2.5 9 9 8z" />
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10" width="14" height="11" rx="2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </>
  ),
  print: (
    <>
      <path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
      <rect x="6" y="14" width="12" height="8" />
    </>
  ),
  download: (
    <>
      <path d="M12 3v12M7 10l5 5 5-5" />
      <path d="M4 20h16" />
    </>
  ),
  check: <path d="m5 12 4 4L19 6" />,
  more: (
    <>
      <circle cx="5" cy="12" r="1" />
      <circle cx="12" cy="12" r="1" />
      <circle cx="19" cy="12" r="1" />
    </>
  ),
  filter: <path d="M3 5h18l-7 8v6l-4 2v-8z" />,
  bell: (
    <>
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
      <path d="M10 21h4" />
    </>
  ),
  gear: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-4V21a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H2.8v-4H3a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1a1.7 1.7 0 0 0 1.9.3A1.7 1.7 0 0 0 10 3V2.8h4V3a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v4H21a1.7 1.7 0 0 0-1.6 1z" />
    </>
  ),
  arrow: (
    <>
      <path d="M5 12h14M14 7l5 5-5 5" />
    </>
  ),
  x: <path d="m6 6 12 12M18 6 6 18" />,
  moon: <path d="M20.7 14.3A8.5 8.5 0 0 1 9.7 3.3 8.5 8.5 0 1 0 20.7 14.3z" />,
}

function Icon({
  name,
  size = 20,
  filled = false,
}: {
  name: IconName
  size?: number
  filled?: boolean
}) {
  return (
    <svg
      className="icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {iconPaths[name]}
    </svg>
  )
}

const nav: { id: Page label: string icon: IconName number?: string }[] = [
  { id: "design", label: "Design System", icon: "grid", number: "00" },
  { id: "dashboard", label: "Dashboard", icon: "dashboard", number: "01" },
  { id: "customers", label: "Customers", icon: "people", number: "02" },
  { id: "customer", label: "Customer Detail", icon: "person", number: "03" },
  { id: "employees", label: "Employees", icon: "wrench", number: "04" },
  { id: "tasks", label: "Task Board", icon: "tasks", number: "05" },
  { id: "inventory", label: "Inventory", icon: "box", number: "06" },
  { id: "invoices", label: "Invoices", icon: "invoice", number: "07" },
  { id: "invoice", label: "Invoice Detail", icon: "receipt", number: "08" },
  { id: "receipt", label: "Receipt", icon: "receipt", number: "09" },
  { id: "states", label: "States & Errors", icon: "warning", number: "10" },
  { id: "flow", label: "Prototype Flow", icon: "flow", number: "11" },
]

const customers = [
  ["Olivia Martin", "(415) 555-0182", "olivia@icloud.com", "420", "2"],
  ["Noah Williams", "(415) 555-0136", "noah.w@example.com", "185", "1"],
  ["Emma Thompson", "(510) 555-0144", "emma.t@example.com", "760", "3"],
  ["Liam Chen", "(628) 555-0129", "liam.chen@example.com", "90", "1"],
  ["Sophia Garcia", "(415) 555-0175", "sophia.g@example.com", "315", "2"],
]

const inventory = [
  [
    "BRK-042",
    "Ceramic Brake Pads",
    "$64.00",
    "3",
    "8",
    "Today, 8:40 AM",
    "LOW STOCK",
  ],
  [
    "OIL-5W30",
    "Synthetic Oil 5W-30",
    "$12.50",
    "24",
    "10",
    "Yesterday",
    "IN STOCK",
  ],
  [
    "FLT-108",
    "Premium Oil Filter",
    "$16.00",
    "6",
    "6",
    "Mon, 2:15 PM",
    "LOW STOCK",
  ],
  [
    "BLT-220",
    "Serpentine Belt",
    "$42.00",
    "14",
    "5",
    "May 18, 2025",
    "IN STOCK",
  ],
  [
    "SPK-IR4",
    "Iridium Spark Plug",
    "$18.75",
    "32",
    "12",
    "May 16, 2025",
    "IN STOCK",
  ],
  [
    "BAT-AGM",
    "AGM Battery 70Ah",
    "$189.00",
    "2",
    "4",
    "May 12, 2025",
    "LOW STOCK",
  ],
]

const invoices = [
  ["#AC-1048", "Olivia Martin", "8ABC123", "OPEN", "$96.00", "—"],
  [
    "#AC-1047",
    "Noah Williams",
    "7XYZ284",
    "ISSUED",
    "$318.64",
    "Today, 9:15 AM",
  ],
  ["#AC-1046", "Emma Thompson", "5MTR881", "PAID", "$142.20", "Yesterday"],
  ["#AC-1045", "Sophia Garcia", "9CAR204", "PAID", "$786.42", "May 20, 2025"],
  ["#AC-1044", "Liam Chen", "6VAN112", "ISSUED", "$224.08", "May 19, 2025"],
]

function Badge({ status }: { status: string }) {
  const tone = ["PAID", "COMPLETED", "IN STOCK"].includes(status)
    ? "green"
    : ["ISSUED", "IN_PROGRESS", "LOW STOCK"].includes(status)
      ? "orange"
      : status === "OPEN"
        ? "blue"
        : "gray"
  return (
    <span className={`badge ${tone}`}>
      <span className="badge-dot" />
      {status.replace("_", " ")}
    </span>
  )
}

function Button({
  children,
  icon,
  tone = "primary",
  onClick,
  disabled,
  title,
}: {
  children: ReactNode
  icon?: IconName
  tone?: "primary" | "secondary" | "danger" | "ghost"
  onClick?: () => void
  disabled?: boolean
  title?: string
}) {
  return (
    <button
      className={`button ${tone}`}
      onClick={onClick}
      disabled={disabled}
      title={title}
    >
      {icon && <Icon name={icon} size={17} />}
      <span>{children}</span>
    </button>
  )
}

function Card({
  children,
  className = "",
}: {
  children: ReactNode
  className?: string
}) {
  return <section className={`card ${className}`}>{children}</section>
}

function Segmented({
  items,
  active,
  onChange,
}: {
  items: string[]
  active: string
  onChange: (item: string) => void
}) {
  return (
    <div className="segmented">
      {items.map((item) => (
        <button
          key={item}
          className={active === item ? "active" : ""}
          onClick={() => onChange(item)}
        >
          {item}
        </button>
      ))}
    </div>
  )
}

function Search({ placeholder = "Search" }: { placeholder?: string }) {
  return (
    <label className="search">
      <Icon name="search" size={17} />
      <input placeholder={placeholder} />
      <kbd>⌘ K</kbd>
    </label>
  )
}

function PageHeader({
  title,
  eyebrow,
  children,
}: {
  title: string
  eyebrow?: string
  children?: ReactNode
}) {
  return (
    <header className="page-header">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
      </div>
      {children && <div className="header-actions">{children}</div>}
    </header>
  )
}

function Field({
  label,
  placeholder,
  error,
  disabled,
  value,
}: {
  label: string
  placeholder?: string
  error?: string
  disabled?: boolean
  value?: string
}) {
  return (
    <label className={`field ${error ? "has-error" : ""}`}>
      <span>{label}</span>
      <input
        placeholder={placeholder}
        disabled={disabled}
        defaultValue={value}
      />
      {error && <small>{error}</small>}
    </label>
  )
}

function Sheet({
  title,
  children,
  onClose,
  wide = false,
}: {
  title: string
  children: ReactNode
  onClose: () => void
  wide?: boolean
}) {
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <section
        className={`sheet ${wide ? "wide" : ""}`}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="grabber" />
        <div className="sheet-header">
          <button className="icon-button" onClick={onClose}>
            <Icon name="x" />
          </button>
          <h2>{title}</h2>
          <Button onClick={onClose}>Done</Button>
        </div>
        {children}
      </section>
    </div>
  )
}

function Empty({
  icon = "box",
  title,
  text,
}: {
  icon?: IconName
  title: string
  text: string
}) {
  return (
    <div className="empty">
      <div className="empty-symbol">
        <Icon name={icon} size={28} />
      </div>
      <h3>{title}</h3>
      <p>{text}</p>
      <Button icon="plus">Create new</Button>
    </div>
  )
}

function Skeleton() {
  return (
    <div className="skeleton-list">
      {[1, 2, 3, 4].map((x) => (
        <div className="skeleton-row" key={x}>
          <span className="sk-circle" />
          <div>
            <span />
            <span />
          </div>
        </div>
      ))}
    </div>
  )
}

function ErrorBanner({
  title = "Unable to save changes",
  text = "The request could not be completed.",
}: {
  title?: string
  text?: string
}) {
  return (
    <div className="error-banner">
      <Icon name="warning" />
      <div>
        <strong>{title}</strong>
        <p>{text}</p>
      </div>
    </div>
  )
}

function Sidebar({ page, setPage }: { page: Page setPage: (p: Page) => void }) {
  return (
    <aside className="sidebar">
      <button className="brand" onClick={() => setPage("dashboard")}>
        <span className="brandmark">
          <Icon name="wrench" size={18} />
        </span>
        <span>
          <strong>AutoCare</strong>
          <small>Service Studio</small>
        </span>
      </button>
      <nav>
        {nav.slice(1, 10).map((item) => (
          <button
            key={item.id}
            className={page === item.id ? "active" : ""}
            onClick={() => setPage(item.id)}
            title={item.label}
          >
            <Icon name={item.icon} />
            <span>{item.label}</span>
            {item.id === "tasks" && <i>6</i>}
          </button>
        ))}
      </nav>
      <div className="sidebar-bottom">
        {nav
          .slice(0, 1)
          .concat(nav.slice(10))
          .map((item) => (
            <button
              key={item.id}
              className={page === item.id ? "active" : ""}
              onClick={() => setPage(item.id)}
              title={item.label}
            >
              <Icon name={item.icon} />
              <span>{item.label}</span>
            </button>
          ))}
        <div className="profile">
          <span className="avatar sm">AM</span>
          <span>
            <strong>Alex Morgan</strong>
            <small>Shop Manager</small>
          </span>
          <Icon name="more" size={18} />
        </div>
      </div>
    </aside>
  )
}

function Topbar({
  title,
  dark,
  toggleDark,
}: {
  title: string
  dark: boolean
  toggleDark: () => void
}) {
  const searchRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const focusSearch = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        searchRef.current?.focus()
      }
    }
    window.addEventListener("keydown", focusSearch)
    return () => window.removeEventListener("keydown", focusSearch)
  }, [])

  return (
    <div className="topbar">
      <div className="crumb">
        <span>AutoCare</span>
        <Icon name="chevron" size={14} />
        <strong>{title}</strong>
      </div>
      <div className="top-actions">
        <label className="top-search">
          <Icon name="search" size={17} />
          <input
            ref={searchRef}
            type="search"
            placeholder="Search records"
            aria-label="Search records"
          />
          <kbd>⌘ K</kbd>
        </label>
        <button
          className={`theme-toggle ${dark ? "active" : ""}`}
          onClick={toggleDark}
          aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
          title={dark ? "Switch to light mode" : "Switch to dark mode"}
        >
          <Icon name="moon" size={17} filled={dark} />
          <span>{dark ? "Dark" : "Light"}</span>
        </button>
        <button className="icon-button notification">
          <Icon name="bell" />
          <i />
        </button>
        <span className="avatar sm">AM</span>
      </div>
    </div>
  )
}

function DesignSystem() {
  const colors = [
    ["Primary", "#007AFF"],
    ["Success", "#34C759"],
    ["Warning", "#FF9500"],
    ["Destructive", "#FF3B30"],
    ["Secondary", "#8E8E93"],
    ["Background", "#F5F5F7"],
    ["Surface", "#FFFFFF"],
    ["Separator", "#E5E5EA"],
  ]
  return (
    <>
      <PageHeader title="Design System" eyebrow="00 · Foundations & Components">
        <Segmented
          items={["Light", "Dark"]}
          active="Light"
          onChange={() => {}}
        />
      </PageHeader>
      <div className="design-grid">
        <Card className="span-2">
          <div className="card-head">
            <div>
              <h2>Colour variables</h2>
              <p>Semantic tokens with light and dark appearances</p>
            </div>
          </div>
          <div className="swatches">
            {colors.map(([name, color]) => (
              <div className="swatch" key={name}>
                <span style={{ background: color }} />
                <strong>{name}</strong>
                <small>{color}</small>
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <div className="card-head">
            <h2>Type scale</h2>
          </div>
          <div className="type-list">
            <div className="large-title">Large Title</div>
            <h2>Title</h2>
            <h3>Headline</h3>
            <p>Body — SF Pro Display</p>
            <small>Footnote and supporting metadata</small>
          </div>
        </Card>
        <Card>
          <div className="card-head">
            <h2>Spacing & radii</h2>
          </div>
          <div className="spacing-demo">
            {[4, 8, 12, 16, 24, 32].map((x) => (
              <div key={x}>
                <span style={{ width: x * 2 }} />
                <small>{x}</small>
              </div>
            ))}
          </div>
          <div className="radius-demo">
            <i />
            <i />
            <i />
          </div>
        </Card>
        <Card className="span-2">
          <div className="card-head">
            <div>
              <h2>Controls</h2>
              <p>Variants, states, and 44pt minimum targets</p>
            </div>
          </div>
          <div className="component-row">
            <Button>Primary</Button>
            <Button tone="secondary">Secondary</Button>
            <Button tone="danger">Destructive</Button>
            <Button tone="primary" disabled>
              Disabled
            </Button>
          </div>
          <div className="component-row">
            <Field label="Text field" placeholder="Default" />
            <Field label="Focused" value="Focused value" />
            <Field label="Error" error="This field is required" />
            <Field label="Disabled" value="Not editable" disabled />
          </div>
          <div className="component-row badges">
            {[
              "PENDING",
              "IN_PROGRESS",
              "COMPLETED",
              "OPEN",
              "ISSUED",
              "PAID",
              "LOW STOCK",
            ].map((x) => (
              <Badge key={x} status={x} />
            ))}
          </div>
        </Card>
        <Card>
          <div className="card-head">
            <h2>Feedback</h2>
          </div>
          <ErrorBanner text="IApiError.message · email: already exists" />
          <div className="toast-inline">
            <Icon name="check" />
            <span>Customer saved</span>
          </div>
          <Skeleton />
        </Card>
        <Card>
          <div className="card-head">
            <h2>Empty state</h2>
          </div>
          <Empty
            title="Nothing here yet"
            text="New records will appear here."
          />
        </Card>
      </div>
    </>
  )
}

function Dashboard({ setPage }: { setPage: (p: Page) => void }) {
  const stats = [
    ["Open tasks", "12", "3 added today", "blue"],
    ["In progress", "6", "Across 4 bays", "orange"],
    ["Low-stock parts", "3", "Reorder soon", "red"],
    ["Outstanding", "$1,842", "Across 5 invoices", "gray"],
  ] as const
  return (
    <>
      <PageHeader
        title="Good morning, Alex"
        eyebrow="Wednesday, May 21 · 72° in San Francisco"
      >
        <Button icon="plus" onClick={() => setPage("customers")}>
          New Customer
        </Button>
      </PageHeader>
      <Card className="overview-strip">
        <div className="overview-intro">
          <span className="live-dot" />
          <div>
            <strong>Today at a glance</strong>
            <small>Last updated 9:42 AM</small>
          </div>
        </div>
        <div className="overview-metrics">
          {stats.map(([label, value, note, tone]) => (
            <div className={`overview-metric ${tone}`} key={label}>
              <p>{label}</p>
              <strong>{value}</strong>
              <small>{note}</small>
            </div>
          ))}
        </div>
      </Card>
      <div className="dashboard-grid">
        <Card className="task-snapshot">
          <div className="card-head">
            <div>
              <h2>Shop floor</h2>
              <p>What’s moving through the bays right now</p>
            </div>
            <button className="link" onClick={() => setPage("tasks")}>
              View board <Icon name="chevron" size={14} />
            </button>
          </div>
          <div className="mini-kanban">
            {[
              ["PENDING", "4"],
              ["IN PROGRESS", "6"],
              ["COMPLETED", "8"],
            ].map(([s, c], i) => (
              <div key={s}>
                <span className={`kanban-dot k${i}`} />
                <small>{s}</small>
                <strong>{c}</strong>
                <div className="stacked-avatars">
                  <span>DR</span>
                  <span>MK</span>
                  <span>+2</span>
                </div>
              </div>
            ))}
          </div>
        </Card>
        <Card className="schedule-card">
          <div className="card-head">
            <div>
              <h2>Today’s appointments</h2>
              <p>Three arrivals still expected</p>
            </div>
            <span className="schedule-date">MAY 21</span>
          </div>
          <div className="schedule-list">
            <button onClick={() => setPage("customers")}>
              <time>10:30</time>
              <span className="schedule-marker blue" />
              <span>
                <strong>Olivia Martin</strong>
                <small>Audi A4 · Oil service</small>
              </span>
              <Badge status="CHECKED IN" />
            </button>
            <button onClick={() => setPage("customer")}>
              <time>1:00</time>
              <span className="schedule-marker orange" />
              <span>
                <strong>Noah Williams</strong>
                <small>Honda CR-V · Brake inspection</small>
              </span>
              <small className="arrival-state">Expected</small>
            </button>
            <button onClick={() => setPage("customer")}>
              <time>3:30</time>
              <span className="schedule-marker gray" />
              <span>
                <strong>Emma Thompson</strong>
                <small>BMW X3 · Tire rotation</small>
              </span>
              <small className="arrival-state">Expected</small>
            </button>
          </div>
        </Card>
        <Card>
          <div className="card-head">
            <div>
              <h2>Low-stock alerts</h2>
              <p>Parts at or below reorder threshold</p>
            </div>
            <button className="link" onClick={() => setPage("inventory")}>
              Inventory
            </button>
          </div>
          <div className="stock-list">
            {[
              ["Brake Pads", 3, 8],
              ["AGM Battery", 2, 4],
              ["Oil Filter", 6, 6],
              ["Air Filter", 4, 5],
              ["Wiper Blades", 3, 6],
            ].map(([name, stock, max]) => (
              <div key={String(name)}>
                <span>
                  <strong>{name}</strong>
                  <small>
                    {stock} of {max} remaining
                  </small>
                </span>
                <div>
                  <i
                    style={{ width: `${(Number(stock) / Number(max)) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <div className="card-head">
            <div>
              <h2>Recent invoices</h2>
              <p>Latest billing activity</p>
            </div>
            <button className="link" onClick={() => setPage("invoices")}>
              View all
            </button>
          </div>
          <div className="compact-table">
            {invoices.slice(0, 5).map((row) => (
              <button key={row[0]} onClick={() => setPage("invoice")}>
                <span className="customer-cell">
                  <i>
                    {row[1]
                      .split(" ")
                      .map((x) => x[0])
                      .join("")}
                  </i>
                  <span>
                    <strong>{row[1]}</strong>
                    <small>{row[2]}</small>
                  </span>
                </span>
                <Badge status={row[3]} />
                <strong>{row[4]}</strong>
              </button>
            ))}
          </div>
        </Card>
      </div>
    </>
  )
}

function Customers({
  setPage,
  openSheet,
}: {
  setPage: (p: Page) => void
  openSheet: (s: string) => void
}) {
  const [view, setView] = useState("Active")
  return (
    <>
      <PageHeader title="Customers" eyebrow="02 · 128 customer profiles">
        <Button icon="plus" onClick={() => openSheet("customer")}>
          New Customer
        </Button>
      </PageHeader>
      <div className="toolbar">
        <Search placeholder="Search name, phone, or email" />
        <Segmented items={["Active", "All"]} active={view} onChange={setView} />
        <button className="icon-button">
          <Icon name="filter" />
        </button>
      </div>
      <Card className="table-card">
        <div className="data-table customer-table">
          <div className="table-head">
            <span>Customer</span>
            <span>Phone</span>
            <span>Email</span>
            <span>Loyalty</span>
            <span>Vehicles</span>
            <span />
          </div>
          {customers.map((r, i) => (
            <button
              className="table-row"
              key={r[0]}
              onClick={() => setPage("customer")}
            >
              <span className="customer-cell">
                <i className={`avatar c${i}`}>
                  {r[0]
                    .split(" ")
                    .map((x) => x[0])
                    .join("")}
                </i>
                <strong>{r[0]}</strong>
              </span>
              <span>{r[1]}</span>
              <span>{r[2]}</span>
              <span className="points">
                <Icon name="star" size={14} filled />
                {r[3]}
              </span>
              <span>{r[4]}</span>
              <Icon name="chevron" size={16} />
            </button>
          ))}
        </div>
        <div className="table-footer">
          <span>Showing 1–5 of 128 customers</span>
          <div>
            <button disabled>Previous</button>
            <button>Next</button>
          </div>
        </div>
      </Card>
    </>
  )
}

function CustomerDetail({ openSheet }: { openSheet: (s: string) => void }) {
  const [tab, setTab] = useState("Vehicles")
  return (
    <>
      <button className="back-link">
        <span>‹</span> Customers
      </button>
      <div className="detail-header">
        <span className="avatar xl">OM</span>
        <div>
          <p className="eyebrow">CUSTOMER SINCE 2022</p>
          <h1>Olivia Martin</h1>
          <p>olivia@icloud.com · (415) 555-0182</p>
        </div>
        <div className="loyalty">
          <span>
            <Icon name="star" filled /> 420 points
          </span>
          <Button tone="secondary" onClick={() => openSheet("redeem")}>
            Redeem points
          </Button>
        </div>
      </div>
      <div className="section-tabs">
        <Segmented
          items={["Vehicles", "Service History"]}
          active={tab}
          onChange={setTab}
        />
      </div>
      {tab === "Vehicles" ? (
        <>
          <div className="section-heading">
            <div>
              <h2>Registered vehicles</h2>
              <p>2 vehicles attached to this customer</p>
            </div>
            <Button icon="plus" onClick={() => openSheet("vehicle")}>
              Register Vehicle
            </Button>
          </div>
          <div className="vehicle-grid">
            <VehicleCard
              type="Car"
              plate="8ABC123"
              name="2021 Audi A4"
              detail="5 seats · Base service $50.00"
            />
            <VehicleCard
              type="Motorcycle"
              plate="24MOTO"
              name="2023 Triumph Trident"
              detail="660 CC · Base service $35.00"
            />
          </div>
          <h2 className="subsection-title">Vehicle type variants</h2>
          <div className="vehicle-variants">
            <VehicleMini type="Car" detail="Seating capacity" />
            <VehicleMini type="Van" detail="Cargo volume (m³)" />
            <VehicleMini type="Motorcycle" detail="Engine CC" />
          </div>
        </>
      ) : (
        <ServiceHistory />
      )}
    </>
  )
}

function VehicleCard({
  type,
  plate,
  name,
  detail,
}: {
  type: string
  plate: string
  name: string
  detail: string
}) {
  return (
    <Card className="vehicle-card">
      <div className="vehicle-top">
        <span className="vehicle-icon">
          <Icon name="car" size={26} />
        </span>
        <button className="icon-button">
          <Icon name="more" />
        </button>
      </div>
      <div>
        <Badge status={type.toUpperCase()} />
        <h2>{name}</h2>
        <span className="plate">{plate}</span>
        <p>{detail}</p>
      </div>
      <div className="card-action">
        <span>View service history</span>
        <Icon name="chevron" size={16} />
      </div>
    </Card>
  )
}
function VehicleMini({ type, detail }: { type: string detail: string }) {
  return (
    <Card className="vehicle-mini">
      <Icon name={type === "Motorcycle" ? "wrench" : "car"} />
      <div>
        <strong>{type}</strong>
        <small>Dynamic field: {detail}</small>
      </div>
      <Icon name="check" />
    </Card>
  )
}
function ServiceHistory() {
  return (
    <div className="timeline">
      {invoices.slice(1, 5).map((r, i) => (
        <div className="timeline-item" key={r[0]}>
          <i />
          <div className="timeline-date">
            {i === 0 ? "Today" : i === 1 ? "Yesterday" : `May ${20 - i}, 2025`}
          </div>
          <Card>
            <div className="history-head">
              <div>
                <strong>{r[0]}</strong>
                <span>Oil service and safety inspection</span>
              </div>
              <Badge status={r[3]} />
              <strong>{r[4]}</strong>
            </div>
            <details>
              <summary>
                2 completed tasks <Icon name="chevron" size={15} />
              </summary>
              <p>Oil and filter replacement · Brake inspection</p>
            </details>
          </Card>
        </div>
      ))}
    </div>
  )
}

function Employees({ openSheet }: { openSheet: (s: string) => void }) {
  const [filter, setFilter] = useState("All")
  const [hours, setHours] = useState(6.5)
  const employees = [
    ["Diego Ruiz", "Mechanic", "Engine", "$4,480.00", "DR"],
    ["Maya Kim", "Mechanic", "Electrical", "$4,120.00", "MK"],
    ["Jordan Lee", "Manager", "Operations", "$6,500.00", "JL"],
    ["Sam Patel", "Mechanic", "Transmission", "$4,760.00", "SP"],
    ["Avery Brooks", "Manager", "Customer Care", "$6,200.00", "AB"],
  ]
  return (
    <>
      <PageHeader title="Employees" eyebrow="04 · Team & compensation">
        <Button icon="plus" onClick={() => openSheet("employee")}>
          New Employee
        </Button>
      </PageHeader>
      <div className="toolbar">
        <Segmented
          items={["All", "Mechanics", "Managers"]}
          active={filter}
          onChange={setFilter}
        />
        <div className="chips">
          <button className="active">Engine</button>
          <button>Transmission</button>
          <button>Electrical</button>
        </div>
      </div>
      <div className="employee-grid">
        {employees
          .filter(
            (e) =>
              filter === "All" ||
              (filter === "Mechanics" && e[1] === "Mechanic") ||
              (filter === "Managers" && e[1] === "Manager"),
          )
          .map((e, i) => (
            <Card className="employee-card" key={e[0]}>
              <div className="employee-head">
                <span className={`avatar lg c${i}`}>{e[4]}</span>
                <button className="icon-button">
                  <Icon name="more" />
                </button>
              </div>
              <h2>{e[0]}</h2>
              <div className="role-line">
                <Badge status={e[1].toUpperCase()} />
                <span>{e[2]}</span>
              </div>
              <div className="salary">
                <small>Computed monthly salary</small>
                <strong>
                  {i === 0
                    ? `$${(4480 + (hours - 6.5) * 48).toFixed(2)}`
                    : e[3]}
                </strong>
                <span>
                  {e[1] === "Mechanic"
                    ? `${i === 0 ? hours : 8} overtime hours`
                    : "Includes monthly bonus"}
                </span>
              </div>
              {e[1] === "Mechanic" ? (
                <button
                  className="card-button"
                  onClick={() => setHours((h) => h + 0.5)}
                >
                  <Icon name="clock" /> Log overtime <span>+0.5h</span>
                </button>
              ) : (
                <button className="card-button">
                  <Icon name="star" /> Bonus{" "}
                  <span>{i === 2 ? "$800" : "$650"}</span>
                </button>
              )}
            </Card>
          ))}
      </div>
    </>
  )
}

type TaskStatus = "PENDING" | "IN_PROGRESS" | "COMPLETED"
const taskData: {
  desc: string
  plate: string
  mechanic: string
  parts: number
  hours: number
  cost: string
  status: TaskStatus
}[] = [
  {
    desc: "Diagnose front brake noise",
    plate: "8ABC123",
    mechanic: "Diego Ruiz",
    parts: 0,
    hours: 0,
    cost: "$0.00",
    status: "PENDING",
  },
  {
    desc: "Electrical system inspection",
    plate: "7XYZ284",
    mechanic: "Maya Kim",
    parts: 1,
    hours: 0.5,
    cost: "$52.00",
    status: "PENDING",
  },
  {
    desc: "Oil and filter replacement",
    plate: "8ABC123",
    mechanic: "Diego Ruiz",
    parts: 1,
    hours: 0.5,
    cost: "$46.00",
    status: "IN_PROGRESS",
  },
  {
    desc: "Transmission fluid service",
    plate: "6VAN112",
    mechanic: "Sam Patel",
    parts: 2,
    hours: 1.5,
    cost: "$184.50",
    status: "IN_PROGRESS",
  },
  {
    desc: "Replace front brake pads",
    plate: "9CAR204",
    mechanic: "Diego Ruiz",
    parts: 1,
    hours: 2,
    cost: "$160.00",
    status: "COMPLETED",
  },
  {
    desc: "Annual safety inspection",
    plate: "5MTR881",
    mechanic: "Maya Kim",
    parts: 0,
    hours: 1,
    cost: "$64.00",
    status: "COMPLETED",
  },
]
function TaskBoard({
  openSheet,
  toast,
}: {
  openSheet: (s: string) => void
  toast: (s: string) => void
}) {
  const [tasks, setTasks] = useState(taskData)
  const move = (idx: number, status: TaskStatus) =>
    setTasks((t) => t.map((x, i) => (i === idx ? { ...x, status } : x)))
  return (
    <>
      <PageHeader title="Task Board" eyebrow="05 · Wednesday, May 21">
        <Button icon="plus" onClick={() => openSheet("newTask")}>
          New Task
        </Button>
      </PageHeader>
      <div className="toolbar">
        <Search placeholder="Search tasks or plates" />
        <div className="select-control">
          All mechanics <span>⌄</span>
        </div>
        <div className="select-control">
          All statuses <span>⌄</span>
        </div>
      </div>
      <div className="kanban">
        {(["PENDING", "IN_PROGRESS", "COMPLETED"] as TaskStatus[]).map(
          (status) => (
            <section className="kanban-column" key={status}>
              <div className={`column-head ${status.toLowerCase()}`}>
                <span />
                <strong>{status.replace("_", " ")}</strong>
                <i>{tasks.filter((t) => t.status === status).length}</i>
              </div>
              <div className="column-content">
                {tasks.map(
                  (task, index) =>
                    task.status === status && (
                      <Card className="task-card" key={task.desc}>
                        <button
                          className="task-main"
                          onClick={() => openSheet("taskDetail")}
                        >
                          <div className="task-title">
                            <strong>{task.desc}</strong>
                            <Icon name="more" size={18} />
                          </div>
                          <span className="plate">{task.plate}</span>
                          <div className="task-meta">
                            <span className="avatar xs">
                              {task.mechanic
                                .split(" ")
                                .map((x) => x[0])
                                .join("")}
                            </span>
                            <span>{task.mechanic}</span>
                          </div>
                          <div className="task-numbers">
                            <span>
                              <small>PARTS</small>
                              <strong>{task.parts}</strong>
                            </span>
                            <span>
                              <small>LABOUR</small>
                              <strong>{task.hours}h</strong>
                            </span>
                            <span>
                              <small>TOTAL</small>
                              <strong>{task.cost}</strong>
                            </span>
                          </div>
                        </button>
                        {status !== "COMPLETED" ? (
                          <button
                            className="state-action"
                            onClick={() =>
                              move(
                                index,
                                status === "PENDING"
                                  ? "IN_PROGRESS"
                                  : "COMPLETED",
                              )
                            }
                          >
                            {status === "PENDING" ? "Start" : "Complete"}{" "}
                            <Icon name="arrow" size={16} />
                          </button>
                        ) : (
                          <div className="locked">
                            <Icon name="lock" size={14} /> Completed · locked
                          </div>
                        )}
                      </Card>
                    ),
                )}
              </div>
            </section>
          ),
        )}
      </div>
      <button
        className="demo-error"
        onClick={() =>
          toast("Invalid transition: Completed tasks cannot be reopened.")
        }
      >
        <Icon name="warning" /> Preview invalid-transition toast
      </button>
    </>
  )
}

function Inventory({ openSheet }: { openSheet: (s: string) => void }) {
  const [filter, setFilter] = useState("All")
  const rows =
    filter === "Low stock"
      ? inventory.filter((r) => r[6] === "LOW STOCK")
      : inventory
  return (
    <>
      <PageHeader title="Inventory" eyebrow="06 · 84 parts · Updated just now">
        <Button
          tone="secondary"
          icon="receipt"
          onClick={() => openSheet("report")}
        >
          Inventory Report
        </Button>
        <Button icon="plus" onClick={() => openSheet("part")}>
          New Part
        </Button>
      </PageHeader>
      <div className="toolbar">
        <Search placeholder="Search code or part name" />
        <Segmented
          items={["All", "Low stock"]}
          active={filter}
          onChange={setFilter}
        />
      </div>
      <Card className="table-card">
        <div className="data-table inventory-table">
          <div className="table-head">
            <span>Part</span>
            <span>Unit price</span>
            <span>Stock</span>
            <span>Threshold</span>
            <span>Last restocked</span>
            <span>Status</span>
            <span />
          </div>
          {rows.map((r) => (
            <div
              className={`table-row ${r[6] === "LOW STOCK" ? "low-row" : ""}`}
              key={r[0]}
            >
              <span>
                <small>{r[0]}</small>
                <strong>{r[1]}</strong>
              </span>
              <strong>{r[2]}</strong>
              <span>{r[3]} units</span>
              <span>{r[4]} units</span>
              <span>{r[5]}</span>
              <Badge status={r[6]} />
              <button className="restock" onClick={() => openSheet("restock")}>
                Restock
              </button>
            </div>
          ))}
        </div>
      </Card>
    </>
  )
}

function Invoices({
  openSheet,
  setPage,
}: {
  openSheet: (s: string) => void
  setPage: (p: Page) => void
}) {
  const [filter, setFilter] = useState("All")
  const rows =
    filter === "All" ? invoices : invoices.filter((r) => r[3] === filter)
  return (
    <>
      <PageHeader title="Invoices" eyebrow="07 · Billing & service orders">
        <Button icon="plus" onClick={() => openSheet("newInvoice")}>
          New Invoice
        </Button>
      </PageHeader>
      <div className="toolbar">
        <Search placeholder="Search invoice, customer, or plate" />
        <Segmented
          items={["All", "OPEN", "ISSUED", "PAID"]}
          active={filter}
          onChange={setFilter}
        />
      </div>
      <Card className="table-card">
        <div className="data-table invoice-table">
          <div className="table-head">
            <span>Invoice</span>
            <span>Customer</span>
            <span>Vehicle</span>
            <span>Status</span>
            <span>Total</span>
            <span>Issued</span>
            <span />
          </div>
          {rows.map((r) => (
            <button
              className="table-row"
              key={r[0]}
              onClick={() => setPage("invoice")}
            >
              <strong>{r[0]}</strong>
              <span>{r[1]}</span>
              <span className="plate-cell">
                <Icon name="car" size={17} />
                {r[2]}
              </span>
              <Badge status={r[3]} />
              <strong>{r[4]}</strong>
              <span>{r[5]}</span>
              <Icon name="chevron" size={16} />
            </button>
          ))}
        </div>
      </Card>
    </>
  )
}

function InvoiceDetail({
  openSheet,
  setPage,
}: {
  openSheet: (s: string) => void
  setPage: (p: Page) => void
}) {
  const [status, setStatus] = useState<"OPEN" | "ISSUED" | "PAID">("OPEN")
  const issue = () => setStatus("ISSUED")
  const settle = () => setStatus("PAID")
  return (
    <>
      <button className="back-link">‹ Invoices</button>
      <div className="invoice-header">
        <div>
          <p className="eyebrow">INVOICE #AC-1048</p>
          <h1>Olivia Martin</h1>
          <p>
            <Icon name="car" size={17} /> 2021 Audi A4{" "}
            <span className="plate">8ABC123</span>
          </p>
        </div>
        <div className={`status-stepper ${status.toLowerCase()}`}>
          {["OPEN", "ISSUED", "PAID"].map((s, i) => (
            <div
              className={
                status === "PAID" ||
                status === s ||
                (status === "ISSUED" && i < 2)
                  ? "done"
                  : ""
              }
              key={s}
            >
              <span>
                {status === "PAID" || (status === "ISSUED" && i === 0) ? (
                  <Icon name="check" size={14} />
                ) : (
                  i + 1
                )}
              </span>
              <small>{s}</small>
            </div>
          ))}
        </div>
      </div>
      {status === "PAID" && (
        <div className="paid-banner">
          <span>
            <Icon name="check" size={22} />
          </span>
          <div>
            <strong>Payment complete</strong>
            <p>Paid Today, 10:42 AM · Olivia earned 93 loyalty points.</p>
          </div>
        </div>
      )}
      <div className="billing-grid">
        <div>
          <Card className="line-items">
            <div className="card-head">
              <div>
                <h2>Service details</h2>
                <p>
                  {status === "OPEN"
                    ? "Editable until this invoice is issued"
                    : "Totals frozen at issue time"}
                </p>
              </div>
              {status !== "OPEN" && (
                <span className="lock-label">
                  <Icon name="lock" size={15} /> Locked
                </span>
              )}
            </div>
            <div className="line-row base">
              <span className="line-icon">
                <Icon name="car" />
              </span>
              <div>
                <strong>Base service fee</strong>
                <small>Car · Standard workshop fee</small>
              </div>
              <strong>$50.00</strong>
            </div>
            <div className="task-group">
              <div className="line-row">
                <span className="line-icon blue">
                  <Icon name="wrench" />
                </span>
                <div>
                  <strong>Oil and filter replacement</strong>
                  <small>Completed by Diego Ruiz</small>
                </div>
                <Badge status="COMPLETED" />
                <strong>$46.00</strong>
              </div>
              <div className="subline">
                <span>Premium Oil Filter</span>
                <span>1 × $16.00</span>
                <strong>$16.00</strong>
              </div>
              <div className="subline">
                <span>Labour</span>
                <span>0.5 hr × $60.00</span>
                <strong>$30.00</strong>
              </div>
            </div>
            <div className="line-subtotal">
              <span>Service subtotal</span>
              <strong>$96.00</strong>
            </div>
          </Card>
          <Card className="activity-card">
            <div className="card-head">
              <h2>Activity</h2>
            </div>
            <div className="activity">
              <span>
                <i />
                <div>
                  <strong>Task completed</strong>
                  <small>Today, 10:18 AM · Diego Ruiz</small>
                </div>
              </span>
              <span>
                <i />
                <div>
                  <strong>Invoice created</strong>
                  <small>Today, 9:15 AM · Alex Morgan</small>
                </div>
              </span>
            </div>
          </Card>
        </div>
        <Card className="totals-card">
          <div className="card-head">
            <h2>Totals</h2>
          </div>
          <div className="total-lines">
            <span>
              <label>Subtotal</label>
              <strong>$96.00</strong>
            </span>
            <button onClick={() => openSheet("discount")}>
              <label>
                Discount <small>10%</small>
              </label>
              <strong className="discount">−$9.60</strong>
            </button>
            <span>
              <label>Taxable amount</label>
              <strong>$86.40</strong>
            </span>
            <button
              disabled={status !== "OPEN"}
              onClick={() => openSheet("tax")}
            >
              <label>
                Tax <small>8%</small>
              </label>
              <strong>$6.91</strong>
            </button>
          </div>
          <div className="grand-total">
            <span>Total</span>
            <strong>$93.31</strong>
            <small>USD · Tax included</small>
          </div>
          <div className="invoice-note">
            <Icon name={status === "OPEN" ? "clock" : "lock"} size={16} />
            <p>
              {status === "OPEN"
                ? "Amounts update as tasks and adjustments change."
                : "This invoice is frozen and cannot be edited."}
            </p>
          </div>
        </Card>
      </div>
      <div className="action-bar">
        <div>
          <strong>
            {status === "OPEN" ? "Ready to issue" : "Invoice total"}
          </strong>
          <span>{status === "OPEN" ? "All 1 task completed" : "$93.31"}</span>
        </div>
        {status === "OPEN" ? (
          <>
            <Button tone="secondary" onClick={() => openSheet("incomplete")}>
              Preview disabled state
            </Button>
            <Button onClick={issue}>Issue Invoice</Button>
          </>
        ) : status === "ISSUED" ? (
          <>
            <Button tone="secondary" onClick={() => setPage("receipt")}>
              View Receipt
            </Button>
            <Button onClick={settle}>Settle & Take Payment</Button>
          </>
        ) : (
          <Button onClick={() => setPage("receipt")}>View Receipt</Button>
        )}
      </div>
    </>
  )
}

function Receipt({ setPage }: { setPage: (p: Page) => void }) {
  return (
    <>
      <PageHeader title="Receipt" eyebrow="09 · Payment confirmation">
        <Button
          tone="secondary"
          icon="arrow"
          onClick={() => setPage("invoice")}
        >
          Back to invoice
        </Button>
        <Button tone="secondary" icon="download">
          Download PDF
        </Button>
        <Button icon="print">Print</Button>
      </PageHeader>
      <div className="receipt-stage">
        <article className="thermal">
          <div className="receipt-logo">
            <span>
              <Icon name="wrench" />
            </span>
            <h2>AUTOCARE</h2>
            <p>Garage & Service Studio</p>
          </div>
          <div className="receipt-meta">
            <span>RECEIPT</span>
            <strong>#AC-1048</strong>
            <p>May 21, 2025 · 10:42 AM</p>
            <p>Customer: Olivia Martin</p>
            <p>Vehicle: Audi A4 · 8ABC123</p>
          </div>
          <div className="receipt-rule" />
          <div className="receipt-lines">
            <span>
              <label>BASE SERVICE — CAR</label>
              <b>$50.00</b>
            </span>
            <span>
              <label>OIL & FILTER REPLACEMENT</label>
              <b>$46.00</b>
            </span>
            <span className="indented">
              <label>Oil filter × 1</label>
              <b>$16.00</b>
            </span>
            <span className="indented">
              <label>Labour · 0.5 hr</label>
              <b>$30.00</b>
            </span>
          </div>
          <div className="receipt-rule" />
          <div className="receipt-totals">
            <span>
              <label>SUBTOTAL</label>
              <b>$96.00</b>
            </span>
            <span>
              <label>DISCOUNT · 10%</label>
              <b>−$9.60</b>
            </span>
            <span>
              <label>TAX · 8%</label>
              <b>$6.91</b>
            </span>
            <span className="receipt-grand">
              <label>TOTAL</label>
              <b>$93.31</b>
            </span>
          </div>
          <div className="paid-stamp">PAID</div>
          <footer>
            <p>PAYMENT · VISA •••• 4242</p>
            <p>93 loyalty points earned</p>
            <strong>Thank you for choosing AutoCare.</strong>
          </footer>
        </article>
      </div>
    </>
  )
}

function States() {
  return (
    <>
      <PageHeader
        title="States & Errors"
        eyebrow="10 · System feedback library"
      />
      <div className="states-grid">
        <Card>
          <div className="state-label">LOADING · SKELETON</div>
          <Skeleton />
        </Card>
        <Card>
          <div className="state-label">EMPTY · NO RESULTS</div>
          <Empty
            icon="search"
            title="No customers found"
            text="Try adjusting your search or filters."
          />
        </Card>
        <Card>
          <div className="state-label">500 · SERVER ERROR</div>
          <div className="big-error">
            <Icon name="warning" size={30} />
            <h3>Something went wrong</h3>
            <p>We couldn’t load this page. Please try again.</p>
            <Button tone="secondary">Try again</Button>
          </div>
        </Card>
        <Card>
          <div className="state-label">400 · VALIDATION</div>
          <ErrorBanner
            title="Check 3 fields"
            text="name: Required · email: Invalid email · phone: Invalid format"
          />
          <Field
            label="Email address"
            value="not-an-email"
            error="Enter a valid email address"
          />
        </Card>
        <Card>
          <div className="state-label">404 · NOT FOUND</div>
          <div className="big-error">
            <strong className="error-code">404</strong>
            <h3>Page not found</h3>
            <p>The page may have moved or no longer exists.</p>
            <Button tone="secondary">Back to Dashboard</Button>
          </div>
        </Card>
        <Card>
          <div className="state-label">409 · CONFLICT</div>
          <ErrorBanner
            title="Customer can’t be deleted"
            text="Customer has vehicles or invoices and cannot be deleted."
          />
        </Card>
      </div>
    </>
  )
}

function PrototypeFlow({ setPage }: { setPage: (p: Page) => void }) {
  const steps: [string, string, Page, IconName][] = [
    ["1", "Find customer", "customers", "people"],
    ["2", "Register customer & car", "customer", "car"],
    ["3", "Create invoice", "invoices", "invoice"],
    ["4", "Add service task", "tasks", "tasks"],
    ["5", "Add part & labour", "tasks", "wrench"],
    ["6", "Start & complete", "tasks", "check"],
    ["7", "Issue & settle", "invoice", "receipt"],
    ["8", "View receipt", "receipt", "print"],
  ]
  return (
    <>
      <PageHeader
        title="Prototype Flow"
        eyebrow="11 · Primary service scenario"
      >
        <Button onClick={() => setPage("customers")} icon="arrow">
          Start prototype
        </Button>
      </PageHeader>
      <Card className="flow-intro">
        <div>
          <span className="flow-icon">
            <Icon name="flow" size={30} />
          </span>
          <div>
            <h2>Customer to payment</h2>
            <p>
              A complete, clickable workshop journey. Select any node to preview
              its product screen.
            </p>
          </div>
        </div>
        <span>8 steps · ~3 minutes</span>
      </Card>
      <div className="flow-map">
        {steps.map((s, i) => (
          <div className="flow-node-wrap" key={s[0]}>
            <button className="flow-node" onClick={() => setPage(s[2])}>
              <span>
                <Icon name={s[3]} />
              </span>
              <small>STEP {s[0]}</small>
              <strong>{s[1]}</strong>
              <p>
                {
                  [
                    "Search or create a profile",
                    "Save vehicle-specific details",
                    "Link customer and vehicle",
                    "Assign the right mechanic",
                    "Build the service cost",
                    "Move work through the board",
                    "Freeze totals and take payment",
                    "Print or download PDF",
                  ][i]
                }
              </p>
              <i>
                Open screen <Icon name="arrow" size={14} />
              </i>
            </button>
            {i < steps.length - 1 && (
              <div className="flow-connector">
                <Icon name="chevron" size={16} />
              </div>
            )}
          </div>
        ))}
      </div>
      <Card className="motion-notes">
        <div>
          <span>
            <Icon name="clock" />
          </span>
          <div>
            <strong>Motion specification</strong>
            <p>
              Sheets slide up in 250ms with spring easing · Segmented controls
              glide · Cards use Smart Animate between task states.
            </p>
          </div>
        </div>
        <div className="motion-token">
          <i />
          <span>
            Spring
            <br />
            <small>0.32, 0.72, 0, 1</small>
          </span>
        </div>
      </Card>
    </>
  )
}

function SheetContent({
  sheet,
  close,
  setPage,
}: {
  sheet: string
  close: () => void
  setPage: (p: Page) => void
}) {
  if (sheet === "customer")
    return (
      <Sheet title="New Customer" onClose={close}>
        <div className="sheet-body">
          <div className="form-grid">
            <Field label="Full name" placeholder="e.g. Olivia Martin" />
            <Field label="Phone" placeholder="(000) 000-0000" />
            <Field
              label="Email"
              value="olivia@icloud.com"
              error="A customer with this email already exists (409)"
            />
          </div>
          <ErrorBanner
            title="Duplicate email"
            text="email: This email is already registered to another customer."
          />
          <div className="sheet-footer">
            <Button tone="secondary" onClick={close}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                close()
                setPage("customer")
              }}
            >
              Save Customer
            </Button>
          </div>
        </div>
      </Sheet>
    )
  if (sheet === "redeem")
    return (
      <Sheet title="Redeem points" onClose={close}>
        <div className="sheet-body">
          <div className="points-hero">
            <Icon name="star" filled />
            <strong>420</strong>
            <span>available points</span>
          </div>
          <Field
            label="Points to redeem"
            value="500"
            error="Insufficient points. Olivia has 420 points available. (422)"
          />
          <p className="form-note">
            100 points = $1.00 discount on an open invoice.
          </p>
          <div className="sheet-footer">
            <Button tone="secondary" onClick={close}>
              Cancel
            </Button>
            <Button disabled>Redeem points</Button>
          </div>
        </div>
      </Sheet>
    )
  if (sheet === "vehicle")
    return (
      <Sheet title="Register Vehicle" onClose={close}>
        <div className="sheet-body">
          <Segmented
            items={["Car", "Van", "Motorcycle"]}
            active="Car"
            onChange={() => {}}
          />
          <div className="form-grid two">
            <Field label="License plate" value="8ABC123" />
            <Field label="Brand" value="Audi" />
            <Field label="Model" value="A4" />
            <Field label="Base service fee" value="$50.00" />
            <Field label="Seating capacity" value="5" />
          </div>
          <div className="variant-hint">
            <Icon name="car" />
            <p>
              <strong>Dynamic vehicle fields</strong>
              <br />
              Van uses cargo volume (m³); Motorcycle uses engine CC.
            </p>
          </div>
          <div className="sheet-footer">
            <Button tone="secondary" onClick={close}>
              Cancel
            </Button>
            <Button onClick={close}>Register Vehicle</Button>
          </div>
        </div>
      </Sheet>
    )
  if (sheet === "employee")
    return (
      <Sheet title="New Employee" onClose={close}>
        <div className="sheet-body">
          <Segmented
            items={["Mechanic", "Manager"]}
            active="Mechanic"
            onChange={() => {}}
          />
          <div className="form-grid two">
            <Field label="Full name" placeholder="Employee name" />
            <Field label="Role" value="Mechanic" disabled />
            <Field label="Specialization" value="Engine" />
            <Field label="Hourly rate" value="$60.00" />
            <Field label="Base salary" value="$3,800.00" />
          </div>
          <p className="form-note">
            Role is locked after creation and cannot be changed in edit mode.
          </p>
          <div className="sheet-footer">
            <Button tone="secondary" onClick={close}>
              Cancel
            </Button>
            <Button onClick={close}>Create Employee</Button>
          </div>
        </div>
      </Sheet>
    )
  if (sheet === "newTask")
    return (
      <Sheet title="New Task" onClose={close}>
        <div className="sheet-body">
          <Field
            label="Open invoice"
            value="#AC-1048 · Olivia Martin · 8ABC123"
          />
          <label className="field">
            <span>Description</span>
            <textarea defaultValue="Oil and filter replacement" />
          </label>
          <Field label="Assign mechanic" value="Diego Ruiz · Engine" />
          <div className="match-hint">
            <Icon name="check" />
            <span>
              <strong>Strong specialization match</strong>Diego’s engine
              expertise matches this task.
            </span>
          </div>
          <div className="sheet-footer">
            <Button tone="secondary" onClick={close}>
              Cancel
            </Button>
            <Button onClick={close}>Create Task</Button>
          </div>
        </div>
      </Sheet>
    )
  if (sheet === "taskDetail")
    return (
      <Sheet title="Task Details" onClose={close} wide>
        <div className="sheet-body task-detail">
          <div className="detail-fields">
            <label className="field">
              <span>Diagnostic findings</span>
              <textarea defaultValue="Oil degraded; filter due for replacement. No visible leaks." />
            </label>
            <div className="parts-box">
              <div className="parts-head">
                <strong>Used parts</strong>
                <Button tone="secondary" icon="plus">
                  Add part
                </Button>
              </div>
              <div className="part-row">
                <span>
                  Premium Oil Filter<small>6 available</small>
                </span>
                <span>Qty 1</span>
                <span>$16.00</span>
                <strong>$16.00</strong>
              </div>
              <ErrorBanner
                title="Insufficient stock (409)"
                text="Requested quantity exceeds 6 units available."
              />
            </div>
            <div className="labour-box">
              <div>
                <strong>Log labour</strong>
                <small>Diego Ruiz · $60.00/hr</small>
              </div>
              <span>0.5 hours</span>
              <strong>$30.00</strong>
            </div>
          </div>
          <aside className="cost-box">
            <h3>Cost breakdown</h3>
            <span>
              <label>Parts</label>
              <strong>$16.00</strong>
            </span>
            <span>
              <label>Labour</label>
              <strong>$30.00</strong>
            </span>
            <div>
              <label>Task cost</label>
              <strong>$46.00</strong>
            </div>
          </aside>
        </div>
      </Sheet>
    )
  if (sheet === "report")
    return (
      <Sheet title="Inventory Report" onClose={close}>
        <div className="sheet-body">
          <Field label="Generated by manager" value="Jordan Lee" />
          <pre className="report">
            AUTOCARE INVENTORY REPORT{"\n"}Generated: May 21, 2025 10:45 AM
            {"\n"}Manager: Jordan Lee{"\n\n"}PARTS TOTAL ............ 84{"\n"}IN
            STOCK ............... 81{"\n"}LOW STOCK ............... 3{"\n"}
            INVENTORY VALUE .. $12,482.50{"\n\n"}ACTION REQUIRED{"\n"}BRK-042
            Brake Pads 3 / 8{"\n"}BAT-AGM AGM Battery 2 / 4
          </pre>
          <div className="sheet-footer">
            <Button tone="secondary" onClick={close}>
              Close
            </Button>
            <Button icon="download">Export .txt</Button>
          </div>
        </div>
      </Sheet>
    )
  if (sheet === "part" || sheet === "restock")
    return (
      <Sheet
        title={sheet === "part" ? "New Part" : "Restock Brake Pads"}
        onClose={close}
      >
        <div className="sheet-body">
          <div className="form-grid two">
            <Field
              label="Part code"
              value="BRK-042"
              disabled={sheet === "restock"}
            />
            <Field label="Part name" value="Ceramic Brake Pads" />
            <Field label="Unit price" value="$64.00" />
            <Field
              label={sheet === "restock" ? "Add quantity" : "Opening stock"}
              value={sheet === "restock" ? "5" : "0"}
            />
            <Field label="Reorder threshold" value="8" />
          </div>
          <p className="form-note">
            Stock quantity is editable on create only. Use Restock for later
            adjustments.
          </p>
          <div className="sheet-footer">
            <Button tone="secondary" onClick={close}>
              Cancel
            </Button>
            <Button onClick={close}>
              {sheet === "restock" ? "Add 5 units" : "Create Part"}
            </Button>
          </div>
        </div>
      </Sheet>
    )
  if (sheet === "newInvoice")
    return (
      <Sheet title="New Invoice" onClose={close}>
        <div className="sheet-body">
          <Field label="Customer" value="Olivia Martin" />
          <Field label="Customer vehicle" value="2021 Audi A4 · 8ABC123" />
          <div className="match-hint">
            <Icon name="check" />
            <span>
              <strong>Ownership verified</strong>This vehicle belongs to Olivia
              Martin.
            </span>
          </div>
          <ErrorBanner
            title="Invalid vehicle"
            text="vehicleId: Vehicle does not belong to the selected customer."
          />
          <div className="sheet-footer">
            <Button tone="secondary" onClick={close}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                close()
                setPage("invoice")
              }}
            >
              Create Invoice
            </Button>
          </div>
        </div>
      </Sheet>
    )
  if (sheet === "discount")
    return (
      <Sheet title="Apply Discount" onClose={close}>
        <div className="sheet-body">
          <Segmented
            items={["Percentage", "Coupon"]}
            active="Percentage"
            onChange={() => {}}
          />
          <Field label="Discount percentage" value="10%" />
          <Field label="Manager approval" placeholder="Optional up to 10%" />
          <p className="form-note">
            A manager is required for discounts above 10%.
          </p>
          <ErrorBanner
            title="INVALID_DISCOUNT (422)"
            text="Discount exceeds the approved limit for this invoice."
          />
          <div className="sheet-footer">
            <Button tone="secondary" onClick={close}>
              Cancel
            </Button>
            <Button onClick={close}>Apply Discount</Button>
          </div>
        </div>
      </Sheet>
    )
  if (sheet === "tax")
    return (
      <Sheet title="Edit Tax Rate" onClose={close}>
        <div className="sheet-body">
          <Field label="Tax rate" value="8%" />
          <p className="form-note">
            Tax rate can only be changed while the invoice is OPEN.
          </p>
          <div className="sheet-footer">
            <Button tone="secondary" onClick={close}>
              Cancel
            </Button>
            <Button onClick={close}>Update Tax</Button>
          </div>
        </div>
      </Sheet>
    )
  if (sheet === "incomplete")
    return (
      <Sheet title="Issue unavailable" onClose={close}>
        <div className="sheet-body">
          <ErrorBanner
            title="Complete all tasks first"
            text="Issue Invoice is disabled while 1 or more tasks are pending or in progress."
          />
          <div className="sheet-footer">
            <Button onClick={close}>Got it</Button>
          </div>
        </div>
      </Sheet>
    )
  return null
}

export default function App() {
  const [page, setPage] = useState<Page>("dashboard")
  const [sheet, setSheet] = useState("")
  const [toast, setToast] = useState("")
  const [dark, setDark] = useState(
    () => localStorage.getItem("autocare-theme") !== "light",
  )
  const current = useMemo(
    () => nav.find((n) => n.id === page)?.label ?? "AutoCare",
    [page],
  )
  const showToast = (text: string) => {
    setToast(text)
    window.setTimeout(() => setToast(""), 3200)
  }
  const toggleDark = () => {
    setDark((value) => {
      const next = !value
      localStorage.setItem("autocare-theme", next ? "dark" : "light")
      return next
    })
  }
  const render = () => {
    switch (page) {
      case "design":
        return <DesignSystem />
      case "dashboard":
        return <Dashboard setPage={setPage} />
      case "customers":
        return <Customers setPage={setPage} openSheet={setSheet} />
      case "customer":
        return <CustomerDetail openSheet={setSheet} />
      case "employees":
        return <Employees openSheet={setSheet} />
      case "tasks":
        return <TaskBoard openSheet={setSheet} toast={showToast} />
      case "inventory":
        return <Inventory openSheet={setSheet} />
      case "invoices":
        return <Invoices openSheet={setSheet} setPage={setPage} />
      case "invoice":
        return <InvoiceDetail openSheet={setSheet} setPage={setPage} />
      case "receipt":
        return <Receipt setPage={setPage} />
      case "states":
        return <States />
      case "flow":
        return <PrototypeFlow setPage={setPage} />
    }
  }
  return (
    <div className={`app-shell ${dark ? "dark" : ""}`}>
      <Sidebar page={page} setPage={setPage} />
      <main className="main">
        <Topbar title={current} dark={dark} toggleDark={toggleDark} />
        <div className="page-content">{render()}</div>
      </main>
      {dark && (
        <a
          className="photo-credit"
          href="https://unsplash.com/@bradleycdunn"
          target="_blank"
          rel="noreferrer"
        >
          Photo by Bradley Dunn · Unsplash
        </a>
      )}
      {sheet && (
        <SheetContent
          sheet={sheet}
          close={() => setSheet("")}
          setPage={setPage}
        />
      )}
      <div className={`toast ${toast ? "show" : ""}`}>
        <Icon name="warning" />
        <span>{toast}</span>
        <button onClick={() => setToast("")}>
          <Icon name="x" size={16} />
        </button>
      </div>
    </div>
  )
}
