"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowDownLeft, ArrowDownRight, ArrowLeft, ArrowRight, ArrowUpRight, Boxes,
  Check, ChevronDown, CircleAlert, Clock3, Download, FileBarChart2, LayoutDashboard,
  LoaderCircle, LogOut, MapPin, Menu, PackagePlus, Plus, Search, ShieldCheck,
  SlidersHorizontal, Sparkles, TrendingDown, TrendingUp, Warehouse, X,
} from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
const initialProduct = { sku: "", name: "", category: "", location: "", unit: "unidad", stock: 0, min_stock: 0 };
const fmt = new Intl.NumberFormat("es-AR");
const dateFmt = new Intl.DateTimeFormat("es-AR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

async function request(path, options = {}) {
  const response = await fetch(`${API}/api${path}`, {
    ...options,
    credentials: "include",
    headers: { "Content-Type": "application/json", ...options.headers },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "No se pudo completar la operación.");
  return data;
}

function Brand({ compact = false }) {
  return <div className={`brand ${compact ? "brand-compact" : ""}`}>
    <div className="brand-mark"><Warehouse size={21} strokeWidth={2.2} /></div>
    {!compact && <div className="brand-copy"><strong>nexo<span>.</span></strong><small>CONTROL DE DEPÓSITO</small></div>}
  </div>;
}

function Button({ children, variant = "primary", className = "", ...props }) {
  return <button className={`button button-${variant} ${className}`} {...props}>{children}</button>;
}

function Pill({ children, tone = "neutral" }) {
  return <span className={`pill pill-${tone}`}><span className="pill-dot" />{children}</span>;
}

function Login({ onLogin, busy, error }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  return <main className="login-layout">
    <section className="login-panel">
      <Brand />
      <div className="login-content">
        <div className="eyebrow"><span className="eyebrow-line" />TU DEPÓSITO, EN ORDEN</div>
        <h1>Todo bajo<br />control<span>.</span></h1>
        <p>Stock claro, movimientos trazables y decisiones a tiempo. Entrá a tu espacio de trabajo.</p>
        <form className="login-form" onSubmit={(event) => { event.preventDefault(); onLogin(email, password); }}>
          <label>Correo electrónico<input autoComplete="username" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
          <label>Contraseña<input autoComplete="current-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
          {error && <div className="form-error"><CircleAlert size={16} />{error}</div>}
          <Button type="submit" className="login-submit" disabled={busy}>{busy ? <LoaderCircle className="spin" size={17} /> : null}Ingresar al depósito <ArrowRight size={17} /></Button>
        </form>
        <div className="login-secure"><ShieldCheck size={16} />Acceso seguro · Sesión protegida</div>
      </div>
      <div className="login-footer">© 2025 Nexo Depósito <span>Hecho para el trabajo real.</span></div>
    </section>
    <aside className="login-art">
      <div className="art-grid" />
      <div className="art-top"><span>OPERACIÓN EN TIEMPO REAL</span><span className="live-dot" /> SISTEMA ACTIVO</div>
      <div className="art-content">
        <div className="art-orbit orbit-one" /><div className="art-orbit orbit-two" />
        <div className="art-icon"><Boxes size={37} strokeWidth={1.5} /></div>
        <div className="art-label">INVENTARIO INTELIGENTE</div>
        <h2>Un depósito<br />que fluye.</h2>
        <p>Visibilidad en cada pasillo.<br />Confianza en cada movimiento.</p>
      </div>
      <div className="art-bottom"><span>01 — EXISTENCIAS</span><span>02 — MOVIMIENTOS</span><span>03 — REPORTES</span></div>
    </aside>
  </main>;
}

function Sidebar({ page, setPage, user, productCount, onLogout, open, onClose }) {
  const links = [
    { id: "dashboard", label: "Resumen", Icon: LayoutDashboard },
    { id: "products", label: "Productos", Icon: Boxes },
    { id: "movements", label: "Movimientos", Icon: ArrowDownLeft },
    { id: "reports", label: "Reportes", Icon: FileBarChart2 },
  ];
  return <>
    {open && <button className="sidebar-backdrop" onClick={onClose} aria-label="Cerrar menú" />}
    <aside className={`sidebar ${open ? "sidebar-open" : ""}`}>
      <div className="sidebar-brand"><Brand /></div>
      <div className="workspace"><div className="workspace-icon"><Warehouse size={18} /></div><div><strong>Depósito central</strong><small>Buenos Aires, AR</small></div><ChevronDown size={15} /></div>
      <div className="nav-caption">MENÚ PRINCIPAL</div>
      <nav className="nav-list">{links.map(({ id, label, Icon }) =>
        <button key={id} onClick={() => { setPage(id); onClose(); }} className={`nav-link ${page === id ? "nav-active" : ""}`}>
          <Icon size={18} strokeWidth={1.8} /><span>{label}</span>
          {id === "products" && <span className="nav-count">{String(productCount).padStart(2, "0")}</span>}
        </button>
      )}</nav>
      <div className="sidebar-bottom">
        <div className="tip-card"><div className="tip-icon"><Sparkles size={16} /></div><strong>Un buen hábito</strong><p>Registrá cada movimiento al momento. Tu inventario siempre va a cerrar.</p></div>
        <button className="profile" onClick={onLogout} title="Cerrar sesión">
          <div className="avatar">{user?.name?.slice(0, 1) || "U"}</div><div className="profile-copy"><strong>{user?.name}</strong><small>{user?.role === "admin" ? "Administrador" : "Operador"}</small></div>
          <LogOut size={17} />
        </button>
      </div>
    </aside>
  </>;
}

function Header({ title, subtitle, action, onMenu }) {
  return <header className="topbar"><button className="mobile-menu" onClick={onMenu} aria-label="Abrir menú"><Menu size={21} /></button>
    <div className="topbar-title"><div className="breadcrumb">DEPÓSITO CENTRAL <span>/</span> <b>{title.toUpperCase()}</b></div><h1>{title}</h1><p>{subtitle}</p></div>
    <div className="topbar-actions"><div className="today-label"><Clock3 size={15} />{new Intl.DateTimeFormat("es-AR", { weekday: "long", day: "numeric", month: "long" }).format(new Date())}</div>{action}</div>
  </header>;
}

function StatCard({ label, value, note, icon: Icon, tone, trend }) {
  return <article className="stat-card"><div className="stat-top"><span>{label}</span><div className={`stat-icon ${tone}`}><Icon size={19} strokeWidth={1.9} /></div></div>
    <div className="stat-value">{value}</div><div className="stat-note">{trend && <span className={trend === "up" ? "trend-up" : "trend-down"}>{trend === "up" ? <TrendingUp size={13} /> : <TrendingDown size={13} />}</span>}{note}</div>
  </article>;
}

function Empty({ title, message }) { return <div className="empty-state"><div><Boxes size={22} /></div><strong>{title}</strong><p>{message}</p></div>; }

function ProductDialog({ product, onClose, onSave, busy, error }) {
  const [form, setForm] = useState(product || initialProduct);
  const editing = Boolean(product);
  const update = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));
  return <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
    <form className="modal" onSubmit={(e) => { e.preventDefault(); onSave(form, editing); }}>
      <div className="modal-head"><div><span className="modal-icon"><PackagePlus size={19} /></span><div><h2>{editing ? "Editar producto" : "Nuevo producto"}</h2><p>{editing ? "Actualizá los datos del artículo." : "Sumá un artículo al inventario."}</p></div></div><button type="button" className="icon-button" onClick={onClose}><X size={19} /></button></div>
      <div className="form-grid">
        <label className="field-wide">Nombre del producto<input autoFocus value={form.name} onChange={(e) => update("name", e.target.value)} placeholder="Ej. Tornillo hexagonal M8" required /></label>
        <label>Código / SKU<input value={form.sku} onChange={(e) => update("sku", e.target.value)} placeholder="TOR-001" required /></label>
        <label>Categoría<input value={form.category} onChange={(e) => update("category", e.target.value)} placeholder="Fijaciones" required /></label>
        <label>Ubicación<input value={form.location} onChange={(e) => update("location", e.target.value)} placeholder="A-01-03" required /></label>
        <label>Unidad<input value={form.unit} onChange={(e) => update("unit", e.target.value)} placeholder="unidad" required /></label>
        {!editing && <><label>Stock inicial<input type="number" min="0" step="1" value={form.stock} onChange={(e) => update("stock", e.target.value)} required /></label>
          <label>Stock mínimo<input type="number" min="0" step="1" value={form.min_stock} onChange={(e) => update("min_stock", e.target.value)} required /></label></>}
        {editing && <label className="field-wide">Stock mínimo<input type="number" min="0" step="1" value={form.min_stock} onChange={(e) => update("min_stock", e.target.value)} required /></label>}
      </div>
      {error && <div className="form-error"><CircleAlert size={16} />{error}</div>}
      <div className="modal-actions"><Button type="button" variant="subtle" onClick={onClose}>Cancelar</Button><Button type="submit" disabled={busy}>{busy && <LoaderCircle className="spin" size={16} />}{editing ? "Guardar cambios" : "Crear producto"}</Button></div>
    </form>
  </div>;
}

function MovementDialog({ products, initialProduct, onClose, onSave, busy, error }) {
  const [form, setForm] = useState({ product_id: initialProduct?.id || products[0]?.id || "", type: "in", quantity: 1, note: "" });
  const product = products.find((item) => String(item.id) === String(form.product_id));
  return <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
    <form className="modal" onSubmit={(e) => { e.preventDefault(); onSave(form); }}>
      <div className="modal-head"><div><span className="modal-icon movement-modal-icon"><ArrowDownLeft size={19} /></span><div><h2>Registrar movimiento</h2><p>Dejá asentado cada ingreso o salida.</p></div></div><button type="button" className="icon-button" onClick={onClose}><X size={19} /></button></div>
      <div className="form-grid">
        <label className="field-wide">Producto<select value={form.product_id} onChange={(e) => setForm({ ...form, product_id: e.target.value })}>{products.map((p) => <option key={p.id} value={p.id}>{p.name} · {p.sku} · {p.stock} {p.unit}</option>)}</select></label>
        <div className="field-wide"><span className="label-text">Tipo de movimiento</span><div className="type-toggle"><button type="button" className={form.type === "in" ? "type-selected type-in" : ""} onClick={() => setForm({ ...form, type: "in" })}><ArrowDownLeft size={16} />Ingreso</button><button type="button" className={form.type === "out" ? "type-selected type-out" : ""} onClick={() => setForm({ ...form, type: "out" })}><ArrowUpRight size={16} />Salida</button></div></div>
        <label>Cantidad<input type="number" min="1" step="1" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} required /></label>
        <div className="stock-preview"><span>Disponible ahora</span><strong>{product ? `${fmt.format(product.stock)} ${product.unit}` : "—"}</strong></div>
        <label className="field-wide">Nota <span className="optional">(opcional)</span><input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="Ej. Reposición de proveedor, pedido #..." /></label>
      </div>
      {error && <div className="form-error"><CircleAlert size={16} />{error}</div>}
      <div className="modal-actions"><Button type="button" variant="subtle" onClick={onClose}>Cancelar</Button><Button type="submit" disabled={busy || products.length === 0}>{busy && <LoaderCircle className="spin" size={16} />}Confirmar movimiento</Button></div>
    </form>
  </div>;
}

function Dashboard({ data, products, movements, setPage, onMovement }) {
  const low = products.filter((p) => p.stock <= p.min_stock);
  return <div className="page-content">
    <div className="welcome-strip"><div className="welcome-icon"><Sparkles size={19} /></div><div><strong>El depósito está en marcha.</strong><span>Acá tenés lo importante para arrancar el día.</span></div><div className="welcome-decoration">BUEN DÍA <span>✳</span></div></div>
    <div className="stats-grid">
      <StatCard label="Productos activos" value={fmt.format(Number(data?.total_products || 0))} note="artículos en catálogo" icon={Boxes} tone="blue" trend="up" />
      <StatCard label="Unidades en depósito" value={fmt.format(Number(data?.total_units || 0))} note="unidades disponibles" icon={Warehouse} tone="green" />
      <StatCard label="Stock bajo" value={fmt.format(Number(data?.low_stock || 0))} note={Number(data?.out_of_stock || 0) > 0 ? `${data.out_of_stock} sin existencias` : "requieren atención"} icon={CircleAlert} tone="amber" />
      <StatCard label="Sin existencias" value={fmt.format(Number(data?.out_of_stock || 0))} note="productos agotados" icon={TrendingDown} tone="red" />
    </div>
    <div className="dashboard-columns">
      <section className="panel attention-panel"><div className="section-heading"><div><h2>Para revisar</h2><p>Productos en el mínimo o por debajo</p></div><button className="text-link" onClick={() => setPage("products")}>Ver inventario <ArrowRight size={15} /></button></div>
        {low.length ? <div className="attention-list">{low.slice(0, 5).map((p) => <div className="attention-row" key={p.id}><div className="product-initial">{p.name.slice(0, 1)}</div><div className="attention-product"><strong>{p.name}</strong><span>{p.sku} <i>·</i> <MapPin size={11} /> {p.location}</span></div><div className="attention-stock"><strong className={p.stock === 0 ? "stock-zero" : ""}>{fmt.format(p.stock)} <small>{p.unit}</small></strong><span>Mín. {p.min_stock}</span></div></div>)}</div> : <Empty title="Todo en orden" message="No hay productos por debajo del mínimo." />}
      </section>
      <section className="panel activity-panel"><div className="section-heading"><div><h2>Actividad reciente</h2><p>Últimos movimientos del depósito</p></div><button className="icon-link" onClick={() => setPage("movements")} aria-label="Ver todos los movimientos"><ArrowRight size={17} /></button></div>
        {movements.length ? <div className="activity-list">{movements.slice(0, 5).map((m) => <div className="activity-row" key={m.id}><div className={`activity-icon ${m.type === "in" ? "activity-in" : "activity-out"}`}>{m.type === "in" ? <ArrowDownLeft size={16} /> : <ArrowUpRight size={16} />}</div><div className="activity-copy"><strong>{m.product_name}</strong><span>{m.type === "in" ? "Ingreso" : "Salida"} · {m.user_name}</span></div><div className="activity-amount"><strong className={m.type === "in" ? "amount-in" : "amount-out"}>{m.type === "in" ? "+" : "−"}{fmt.format(m.quantity)}</strong><span>{dateFmt.format(new Date(m.created_at))}</span></div></div>)}</div> : <Empty title="Aún no hay movimientos" message="Cuando registres uno, aparecerá acá." />}
        <button className="quick-movement" onClick={onMovement}><span><Plus size={16} /></span>Registrar movimiento rápido <ArrowRight size={15} /></button>
      </section>
    </div>
    <div className="bottom-note"><div><ShieldCheck size={16} /><span>Inventario al día</span></div><p>Las existencias se actualizan con cada movimiento registrado.</p><span className="note-time"><span className="live-dot" />Sincronizado ahora</span></div>
  </div>;
}

function Products({ products, user, onEdit, onDelete, onMovement }) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const filtered = useMemo(() => products.filter((p) => {
    const match = `${p.name} ${p.sku} ${p.category} ${p.location}`.toLowerCase().includes(search.toLowerCase());
    return match && (filter === "all" || (filter === "low" && p.stock <= p.min_stock) || (filter === "available" && p.stock > p.min_stock));
  }), [products, search, filter]);
  return <div className="page-content"><section className="panel inventory-panel">
    <div className="inventory-toolbar"><div><div className="table-title"><h2>Inventario</h2><span>{products.length} productos</span></div><p>Cada artículo, en su lugar.</p></div>
      <div className="toolbar-actions"><div className="search-box"><Search size={16} /><input placeholder="Buscar producto, código o ubicación..." value={search} onChange={(e) => setSearch(e.target.value)} /></div><label className="filter-select"><SlidersHorizontal size={15} /><select value={filter} onChange={(e) => setFilter(e.target.value)}><option value="all">Todos</option><option value="low">Stock bajo</option><option value="available">En stock</option></select></label></div>
    </div>
    <div className="table-wrap"><table className="data-table"><thead><tr><th>PRODUCTO</th><th>CATEGORÍA</th><th>UBICACIÓN</th><th>EXISTENCIAS</th><th>ESTADO</th><th><span className="sr-only">Acciones</span></th></tr></thead><tbody>
      {filtered.map((p) => { const low = p.stock <= p.min_stock; return <tr key={p.id}><td><div className="table-product"><div className="product-initial">{p.name.slice(0, 1)}</div><div><strong>{p.name}</strong><span>{p.sku}</span></div></div></td><td><span className="category-tag">{p.category}</span></td><td><span className="location-cell"><MapPin size={13} />{p.location}</span></td><td><div className="stock-cell"><strong className={p.stock === 0 ? "stock-zero" : ""}>{fmt.format(p.stock)} <small>{p.unit}</small></strong><span>Mín. {fmt.format(p.min_stock)}</span></div></td><td><Pill tone={low ? "warning" : "success"}>{low ? (p.stock === 0 ? "Agotado" : "Stock bajo") : "Disponible"}</Pill></td><td><div className="row-actions">{user.role === "admin" && <><button className="row-action" title="Editar" onClick={() => onEdit(p)}><SlidersHorizontal size={15} /></button><button className="row-action row-delete" title="Dar de baja" onClick={() => onDelete(p)}><X size={16} /></button></>}<button className="row-move" title="Registrar movimiento" onClick={() => onMovement(p.id)}><ArrowRight size={16} /></button></div></td></tr>; })}
    </tbody></table>{filtered.length === 0 && <Empty title="No encontramos productos" message={search ? "Probá con otro nombre, código o ubicación." : "No hay productos en esta vista."} />}</div>
    <div className="table-footer"><span>Mostrando <strong>{filtered.length}</strong> de <strong>{products.length}</strong> productos</span><span>Stock actualizado en tiempo real <span className="live-dot" /></span></div>
  </section></div>;
}

function Movements({ movements }) {
  const [search, setSearch] = useState("");
  const filtered = movements.filter((m) => `${m.product_name} ${m.sku} ${m.user_name} ${m.note}`.toLowerCase().includes(search.toLowerCase()));
  return <div className="page-content"><section className="panel inventory-panel">
    <div className="inventory-toolbar"><div><div className="table-title"><h2>Registro de movimientos</h2><span>{movements.length} registros</span></div><p>Trazabilidad de cada ingreso y salida.</p></div><div className="toolbar-actions"><div className="search-box"><Search size={16} /><input placeholder="Buscar producto, código o responsable..." value={search} onChange={(e) => setSearch(e.target.value)} /></div></div></div>
    <div className="table-wrap"><table className="data-table movement-table"><thead><tr><th>MOVIMIENTO</th><th>PRODUCTO</th><th>RESPONSABLE</th><th>CAMBIO DE STOCK</th><th>FECHA Y HORA</th></tr></thead><tbody>
      {filtered.map((m) => <tr key={m.id}><td><Pill tone={m.type === "in" ? "success" : "blue"}>{m.type === "in" ? "Ingreso" : "Salida"}</Pill></td><td><div className="table-product"><div className={`activity-icon ${m.type === "in" ? "activity-in" : "activity-out"}`}>{m.type === "in" ? <ArrowDownLeft size={16} /> : <ArrowUpRight size={16} />}</div><div><strong>{m.product_name}</strong><span>{m.sku}{m.note && ` · ${m.note}`}</span></div></div></td><td><span className="responsible-cell"><span className="mini-avatar">{m.user_name?.slice(0, 1)}</span>{m.user_name}</span></td><td><div className="change-cell"><strong className={m.type === "in" ? "amount-in" : "amount-out"}>{m.type === "in" ? "+" : "−"}{fmt.format(m.quantity)} {m.unit}</strong><span>{fmt.format(m.before_stock)} <ArrowRight size={11} /> {fmt.format(m.after_stock)}</span></div></td><td><span className="date-cell">{dateFmt.format(new Date(m.created_at))}</span></td></tr>)}
    </tbody></table>{filtered.length === 0 && <Empty title="Sin movimientos para mostrar" message="Los ingresos y salidas registrados aparecerán en esta lista." />}</div>
    <div className="table-footer"><span>Mostrando <strong>{filtered.length}</strong> registros recientes</span><span>El stock se actualiza al confirmar cada movimiento</span></div>
  </section></div>;
}

function Reports({ report }) {
  const max = Math.max(1, ...report.weekly.map((d) => Math.max(d.incoming, d.outgoing)));
  const totalIn = report.weekly.reduce((n, d) => n + d.incoming, 0);
  const totalOut = report.weekly.reduce((n, d) => n + d.outgoing, 0);
  const exportCsv = () => {
    const rows = [["Categoría", "Productos", "Unidades", "Stock bajo"], ...report.categories.map((r) => [r.category, r.products, r.units, r.low_stock])];
    const csv = `\uFEFF${rows.map((row) => row.map((field) => `"${String(field).replaceAll('"', '""')}"`).join(";")).join("\n")}`;
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a"); a.href = url; a.download = "reporte-inventario.csv"; a.click(); URL.revokeObjectURL(url);
  };
  return <div className="page-content">
    <div className="report-toolbar"><div><div className="table-title"><h2>Una mirada más clara.</h2></div><p>El pulso del depósito en los últimos 7 días.</p></div><Button variant="outline" onClick={exportCsv}><Download size={16} />Exportar inventario CSV</Button></div>
    <div className="report-stats"><StatCard label="Unidades ingresadas" value={fmt.format(totalIn)} note="últimos 7 días" icon={ArrowDownLeft} tone="green" trend="up" /><StatCard label="Unidades despachadas" value={fmt.format(totalOut)} note="últimos 7 días" icon={ArrowUpRight} tone="blue" /><StatCard label="Categorías activas" value={fmt.format(report.categories.length)} note="en tu inventario" icon={Boxes} tone="amber" /></div>
    <div className="report-columns"><section className="panel chart-panel"><div className="section-heading"><div><h2>Ritmo de operación</h2><p>Unidades que entraron y salieron por día</p></div><div className="chart-legend"><span><i className="legend-in" />Ingresos</span><span><i className="legend-out" />Salidas</span></div></div>
      <div className="chart-area"><div className="chart-y"><span>{fmt.format(max)}</span><span>{fmt.format(Math.round(max * .66))}</span><span>{fmt.format(Math.round(max * .33))}</span><span>0</span></div><div className="chart-main"><div className="chart-grid"><i /><i /><i /><i /></div><div className="bar-list">{report.weekly.map((day) => <div className="bar-group" key={day.date}><div className="bars"><div className="bar bar-in" style={{ height: `${Math.max(3, (day.incoming / max) * 100)}%` }} title={`${day.incoming} ingresos`} /><div className="bar bar-out" style={{ height: `${Math.max(3, (day.outgoing / max) * 100)}%` }} title={`${day.outgoing} salidas`} /></div><span>{day.date}</span></div>)}</div></div></div>
    </section>
    <section className="panel categories-panel"><div className="section-heading"><div><h2>Por categoría</h2><p>Cómo se distribuye el stock</p></div></div>
      {report.categories.length ? <div className="category-list">{report.categories.map((c, i) => <div className="category-row" key={c.category}><div className={`category-color category-color-${i % 4}`} /><div className="category-copy"><strong>{c.category}</strong><span>{c.products} productos · {fmt.format(c.units)} unidades</span></div><div className="category-count">{c.low_stock > 0 && <span>{c.low_stock} bajo</span>}<strong>{fmt.format(c.units)}</strong></div></div>)}</div> : <Empty title="Sin categorías" message="Cuando tengas productos, acá verás su distribución." />}
    </section></div>
    <section className="panel top-products"><div className="section-heading"><div><h2>Más despachados</h2><p>Los productos con mayor movimiento de salida</p></div><span className="subtle-period">HISTÓRICO</span></div><div className="top-product-list">{report.topProducts.map((p, i) => <div className="top-product" key={p.sku}><span className="rank">0{i + 1}</span><div className="top-product-copy"><strong>{p.name}</strong><span>{p.sku}</span></div><div className="top-meter"><i style={{ width: `${Math.max(p.outgoing ? 8 : 0, (p.outgoing / Math.max(1, report.topProducts[0]?.outgoing)) * 100)}%` }} /></div><strong className="top-number">{fmt.format(p.outgoing)} <small>unid.</small></strong></div>)}</div></section>
  </div>;
}

const pageMeta = {
  dashboard: ["Resumen", "Una vista rápida de lo que pasa hoy."],
  products: ["Productos", "Lo que entra, sale y espera en cada ubicación."],
  movements: ["Movimientos", "Cada ingreso y salida, con su historia."],
  reports: ["Reportes", "Datos concretos para decidir mejor."],
};

export default function Home() {
  const [user, setUser] = useState(null);
  const [page, setPage] = useState("dashboard");
  const [dashboard, setDashboard] = useState(null);
  const [products, setProducts] = useState([]);
  const [movements, setMovements] = useState([]);
  const [report, setReport] = useState({ categories: [], weekly: [], topProducts: [] });
  const [loading, setLoading] = useState(true);
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [toast, setToast] = useState("");
  const [modal, setModal] = useState(null);
  const [modalBusy, setModalBusy] = useState(false);
  const [modalError, setModalError] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const showToast = useCallback((message) => { setToast(message); window.setTimeout(() => setToast(""), 3200); }, []);
  const loadData = useCallback(async () => {
    if (!user) return;
    try {
      const [dash, productData, movementData, reportData] = await Promise.all([
        request("/dashboard"), request("/products"), request("/movements?limit=100"), request("/reports"),
      ]);
      setDashboard(dash.summary); setProducts(productData.products); setMovements(movementData.movements); setReport(reportData);
    } catch (error) {
      if (error.message.includes("iniciá sesión") || error.message.includes("sesión venció")) { setUser(null); setLoginError(""); }
      else showToast(error.message);
    }
  }, [user, showToast]);

  useEffect(() => {
    request("/auth/me").then(({ user: current }) => setUser(current)).catch(() => setUser(null)).finally(() => setLoading(false));
  }, []);
  useEffect(() => { if (user) loadData(); }, [user, loadData, refreshKey]);

  const login = async (email, password) => {
    setLoginBusy(true); setLoginError("");
    try { const data = await request("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }); setUser(data.user); }
    catch (error) { setLoginError(error.message); }
    finally { setLoginBusy(false); }
  };
  const logout = async () => { try { await request("/auth/logout", { method: "POST" }); } finally { setUser(null); setPage("dashboard"); } };
  const saveProduct = async (form, editing) => {
    setModalBusy(true); setModalError("");
    try {
      const id = form.id;
      const payload = { ...form, stock: Number(form.stock), min_stock: Number(form.min_stock) };
      await request(editing ? `/products/${id}` : "/products", { method: editing ? "PATCH" : "POST", body: JSON.stringify(payload) });
      setModal(null); setRefreshKey((v) => v + 1); showToast(editing ? "Producto actualizado." : "Producto creado.");
    } catch (error) { setModalError(error.message); }
    finally { setModalBusy(false); }
  };
  const saveMovement = async (form) => {
    setModalBusy(true); setModalError("");
    try {
      await request("/movements", { method: "POST", body: JSON.stringify({ ...form, product_id: Number(form.product_id), quantity: Number(form.quantity) }) });
      setModal(null); setRefreshKey((v) => v + 1); showToast(form.type === "in" ? "Ingreso registrado y stock actualizado." : "Salida registrada y stock actualizado.");
    } catch (error) { setModalError(error.message); }
    finally { setModalBusy(false); }
  };
  const deleteProduct = async (product) => {
    if (!window.confirm(`¿Dar de baja "${product.name}"? El historial de movimientos se conserva.`)) return;
    try { await request(`/products/${product.id}`, { method: "DELETE" }); setRefreshKey((v) => v + 1); showToast("Producto dado de baja."); }
    catch (error) { showToast(error.message); }
  };
  const openProduct = (product = null) => { setModalError(""); setModal({ type: "product", product }); };
  const openMovement = (productId = null) => {
    setModalError("");
    if (!products.length) return showToast("Primero necesitás productos activos para registrar movimientos.");
    if (productId) {
      const selected = products.find((p) => p.id === productId);
      if (selected) setModal({ type: "movement", product: selected });
      else setModal({ type: "movement", product: null });
    } else setModal({ type: "movement", product: null });
  };

  if (loading) return <div className="loading-screen"><Brand /><LoaderCircle className="spin" size={25} /></div>;
  if (!user) return <Login onLogin={login} busy={loginBusy} error={loginError} />;
  const [title, subtitle] = pageMeta[page];
  const action = page === "products" && user.role === "admin"
    ? <Button onClick={() => openProduct()}><Plus size={17} />Nuevo producto</Button>
    : page === "movements" ? <Button onClick={() => openMovement()}><Plus size={17} />Registrar movimiento</Button>
      : page === "dashboard" ? <Button onClick={() => openMovement()}><Plus size={17} />Movimiento rápido</Button> : null;

  return <div className="app-shell">
    <Sidebar page={page} setPage={setPage} user={user} productCount={products.length} onLogout={logout} open={mobileOpen} onClose={() => setMobileOpen(false)} />
    <main className="main-area"><Header title={title} subtitle={subtitle} action={action} onMenu={() => setMobileOpen(true)} />
      {page === "dashboard" && <Dashboard data={dashboard} products={products} movements={movements} setPage={setPage} onMovement={() => openMovement()} />}
      {page === "products" && <Products products={products} user={user} onEdit={(p) => openProduct(p)} onDelete={deleteProduct} onMovement={openMovement} />}
      {page === "movements" && <Movements movements={movements} />}
      {page === "reports" && <Reports report={report} />}
    </main>
    {modal?.type === "product" && <ProductDialog key={modal.product?.id || "new"} product={modal.product} onClose={() => setModal(null)} onSave={saveProduct} busy={modalBusy} error={modalError} />}
    {modal?.type === "movement" && <MovementDialog key={modal.product?.id || "new-movement"} products={products} initialProduct={modal.product} onClose={() => setModal(null)} onSave={saveMovement} busy={modalBusy} error={modalError} />}
    {toast && <div className="toast"><span><Check size={15} /></span>{toast}</div>}
  </div>;
}
