import { useEffect, useMemo, useState } from "react"
import { useAuth } from "../context/auth.js"
import { api } from "../services/api.js"
import Icon from "./Icons.jsx"

const navigation = {
  patient: [
    { key: "overview", label: "Overview", icon: "grid" },
    { key: "doctors", label: "Find a doctor", icon: "stethoscope" },
    { key: "appointments", label: "My appointments", icon: "calendar" },
  ],
  doctor: [
    { key: "overview", label: "Overview", icon: "grid" },
    { key: "requests", label: "Appointment requests", icon: "calendar" },
  ],
  admin: [
    { key: "overview", label: "Overview", icon: "grid" },
    { key: "users", label: "Manage users", icon: "users" },
    { key: "appointments", label: "All appointments", icon: "calendar" },
  ],
}

const roleNames = { patient: "Patient portal", doctor: "Doctor workspace", admin: "Clinic administration" }
const dateToday = () => {
  const date = new Date()
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
}

function formatDate(value, options = { month: "short", day: "numeric", year: "numeric" }) {
  if (!value) return "—"
  const [year, month, day] = String(value).slice(0, 10).split("-").map(Number)
  if (!year || !month || !day) return "—"
  return new Date(year, month - 1, day).toLocaleDateString(undefined, options)
}

function initials(name = "") {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0] || "").join("").toUpperCase() || "?"
}

function Avatar({ name, tone = 0, large = false }) {
  return <span className={`avatar avatar--${tone % 5}${large ? " avatar--large" : ""}`}>{initials(name)}</span>
}

function StatusBadge({ status }) {
  const label = status ? `${status[0].toUpperCase()}${status.slice(1)}` : "Unknown"
  return <span className={`status-badge status-badge--${status || "unknown"}`}><i />{label}</span>
}

function StatCard({ label, value, note, icon, tone }) {
  return (
    <article className="stat-card">
      <div className={`stat-icon stat-icon--${tone}`}><Icon name={icon} size={19} /></div>
      <span className="stat-label">{label}</span>
      <strong className="stat-value">{value}</strong>
      <span className="stat-note">{note}</span>
    </article>
  )
}

function EmptyState({ icon = "calendar", title, detail, action, onAction }) {
  return (
    <div className="empty-state">
      <span className="empty-icon"><Icon name={icon} size={23} /></span>
      <strong>{title}</strong>
      <p>{detail}</p>
      {action && <button className="button button--soft" onClick={onAction} type="button">{action}<Icon name="arrow" size={16} /></button>}
    </div>
  )
}

function AppointmentItem({ appointment, role, index, onCancel, onStatus, busyKey }) {
  const patient = appointment.patient || {}
  const doctor = appointment.doctor || {}
  const otherPerson = role === "patient" ? doctor : patient
  const actionBusy = busyKey === appointment._id
  return (
    <article className="appointment-item">
      <div className="appointment-date-block">
        <strong>{formatDate(appointment.appointmentDate, { month: "short", day: "numeric" }).split(" ")[1]?.replace(",", "") || "—"}</strong>
        <span>{formatDate(appointment.appointmentDate, { month: "short" }).toUpperCase()}</span>
      </div>
      <div className="appointment-main">
        <div className="appointment-main__top">
          <div className="appointment-person">
            <Avatar name={otherPerson.name} tone={index} />
            <div><strong>{otherPerson.name || "Account unavailable"}</strong><span>{role === "patient" ? doctor.specialization || "Doctor" : patient.email || "Patient"}</span></div>
          </div>
          <StatusBadge status={appointment.status} />
        </div>
        <p className="appointment-reason">{appointment.reason}</p>
        <div className="appointment-meta"><span><Icon name="clock" size={15} />{appointment.appointmentTime}</span><span><Icon name="calendar" size={15} />{formatDate(appointment.appointmentDate)}</span></div>
        {role === "doctor" && appointment.status === "pending" && (
          <div className="appointment-actions">
            <button type="button" className="button button--primary button--small" disabled={actionBusy} onClick={() => onStatus(appointment._id, "approved")}><Icon name="check" size={16} /> Approve</button>
            <button type="button" className="button button--outline button--small" disabled={actionBusy} onClick={() => onStatus(appointment._id, "rejected")}><Icon name="close" size={16} /> Decline</button>
          </div>
        )}
        {role === "patient" && appointment.status === "pending" && (
          <button type="button" className="text-button cancel-link" disabled={actionBusy} onClick={() => onCancel(appointment._id)}>Cancel request</button>
        )}
      </div>
    </article>
  )
}

function DoctorCard({ doctor, index, onBook }) {
  return (
    <article className="doctor-card">
      <div className="doctor-card__top">
        <Avatar name={doctor.name} tone={index} large />
        <span className="doctor-rating"><span>✦</span> Verified</span>
      </div>
      <div className="doctor-card__info">
        <h3>{doctor.name}</h3>
        <p>{doctor.specialization || "General practitioner"}</p>
      </div>
      <div className="doctor-card__details"><span><Icon name="stethoscope" size={15} /> {doctor.experience || 0} years experience</span></div>
      <button type="button" className="button button--outline doctor-book" onClick={() => onBook(doctor)}>Book appointment<Icon name="arrow" size={16} /></button>
    </article>
  )
}

function SearchBox({ value, onChange, placeholder }) {
  return (
    <label className="search-box">
      <Icon name="search" size={18} />
      <input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} aria-label={placeholder} />
      {value && <button type="button" aria-label="Clear search" onClick={() => onChange("")}><Icon name="close" size={15} /></button>}
    </label>
  )
}

function BookModal({ doctor, onClose, onSubmit, busy, error }) {
  const [form, setForm] = useState({ appointmentDate: "", appointmentTime: "", reason: "" })
  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="book-title">
        <div className="modal-heading"><div><span className="eyebrow">YOUR NEXT STEP</span><h2 id="book-title">Request an appointment</h2></div><button type="button" className="icon-button" aria-label="Close dialog" onClick={onClose}><Icon name="close" /></button></div>
        <div className="modal-doctor"><Avatar name={doctor.name} large /><div><strong>{doctor.name}</strong><span>{doctor.specialization} · {doctor.experience || 0} years experience</span></div></div>
        <form className="modal-form" onSubmit={(event) => { event.preventDefault(); onSubmit(form) }}>
          <div className="form-grid">
            <label className="field"><span>Preferred date</span><input type="date" min={dateToday()} required value={form.appointmentDate} onChange={(event) => setForm({ ...form, appointmentDate: event.target.value })} /></label>
            <label className="field"><span>Preferred time</span><input type="time" required value={form.appointmentTime} onChange={(event) => setForm({ ...form, appointmentTime: event.target.value })} /></label>
          </div>
          <label className="field"><span>Reason for visit</span><textarea rows="4" maxLength={1000} required placeholder="Briefly tell the doctor what you'd like help with…" value={form.reason} onChange={(event) => setForm({ ...form, reason: event.target.value })} /></label>
          {error && <div className="form-alert" role="alert">{error}</div>}
          <div className="modal-footer"><span>Your request will be sent to the doctor for approval.</span><button className="button button--primary" disabled={busy} type="submit">{busy ? "Sending request…" : "Send appointment request"}<Icon name="arrow" size={17} /></button></div>
        </form>
      </section>
    </div>
  )
}

function DoctorModal({ onClose, onSubmit, busy, error }) {
  const [form, setForm] = useState({ name: "", email: "", password: "", specialization: "", experience: "" })
  const update = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }))
  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="doctor-title">
        <div className="modal-heading"><div><span className="eyebrow">TEAM MANAGEMENT</span><h2 id="doctor-title">Add a doctor</h2></div><button type="button" className="icon-button" aria-label="Close dialog" onClick={onClose}><Icon name="close" /></button></div>
        <p className="modal-intro">Create a secure account for a new member of your care team.</p>
        <form className="modal-form" onSubmit={(event) => { event.preventDefault(); onSubmit({ ...form, experience: Number(form.experience) }) }}>
          <label className="field"><span>Doctor's name</span><input required maxLength={100} value={form.name} onChange={update("name")} placeholder="e.g. Dr. Ahmed" /></label>
          <label className="field"><span>Email address</span><input type="email" required value={form.email} onChange={update("email")} placeholder="doctor@clinic.com" /></label>
          <div className="form-grid">
            <label className="field"><span>Specialization</span><input required value={form.specialization} onChange={update("specialization")} placeholder="e.g. Cardiology" /></label>
            <label className="field"><span>Years of experience</span><input type="number" min="0" max="80" required value={form.experience} onChange={update("experience")} placeholder="5" /></label>
          </div>
          <label className="field"><span>Temporary password</span><input type="password" minLength={8} required value={form.password} onChange={update("password")} placeholder="At least 8 characters" /></label>
          {error && <div className="form-alert" role="alert">{error}</div>}
          <div className="modal-footer"><span>Share the temporary password securely.</span><button className="button button--primary" disabled={busy} type="submit">{busy ? "Creating account…" : "Create doctor account"}<Icon name="arrow" size={17} /></button></div>
        </form>
      </section>
    </div>
  )
}

function PageTitle({ eyebrow, title, detail, action, onAction }) {
  return (
    <div className="page-title">
      <div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1>{detail && <p>{detail}</p>}</div>
      {action && <button type="button" className="button button--primary page-title__action" onClick={onAction}><Icon name="plus" size={18} />{action}</button>}
    </div>
  )
}

export default function Dashboard() {
  const { user, token, signOut } = useAuth()
  const [activePage, setActivePage] = useState("overview")
  const [doctors, setDoctors] = useState([])
  const [appointments, setAppointments] = useState([])
  const [users, setUsers] = useState([])
  const [stats, setStats] = useState({})
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState("")
  const [actionError, setActionError] = useState("")
  const [busyKey, setBusyKey] = useState("")
  const [selectedDoctor, setSelectedDoctor] = useState(null)
  const [showDoctorModal, setShowDoctorModal] = useState(false)
  const [modalBusy, setModalBusy] = useState(false)
  const [modalError, setModalError] = useState("")
  const [doctorSearch, setDoctorSearch] = useState("")
  const [specializationFilter, setSpecializationFilter] = useState("")
  const [userSearch, setUserSearch] = useState("")
  const [appointmentSearch, setAppointmentSearch] = useState("")
  const [refreshKey, setRefreshKey] = useState(0)
  const [notice, setNotice] = useState("")

  useEffect(() => {
    let active = true
    async function load() {
      try {
        let nextDoctors = []
        let nextAppointments = []
        let nextUsers = []
        let nextStats = {}
        if (user.role === "patient") {
          const [doctorResult, appointmentResult] = await Promise.all([
            api("/doctors", { token }),
            api("/appointments/my", { token }),
          ])
          nextDoctors = doctorResult.doctors
          nextAppointments = appointmentResult.appointments
        } else if (user.role === "doctor") {
          const result = await api("/appointments/doctor", { token })
          nextAppointments = result.appointments
        } else {
          const [statsResult, userResult, appointmentResult] = await Promise.all([
            api("/admin/stats", { token }),
            api("/admin/users", { token }),
            api("/admin/appointments", { token }),
          ])
          nextStats = statsResult.stats
          nextUsers = userResult.users
          nextAppointments = appointmentResult.appointments
        }
        if (active) {
          setDoctors(nextDoctors)
          setAppointments(nextAppointments)
          setUsers(nextUsers)
          setStats(nextStats)
          setLoadError("")
        }
      } catch (error) {
        if (active) setLoadError(error.message)
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => { active = false }
  }, [token, user, refreshKey])
  const filteredDoctors = useMemo(() => doctors.filter((doctor) => {
    const matchesText = `${doctor.name} ${doctor.specialization}`.toLowerCase().includes(doctorSearch.trim().toLowerCase())
    return matchesText && (!specializationFilter || doctor.specialization === specializationFilter)
  }), [doctors, doctorSearch, specializationFilter])
  const specializations = useMemo(() => [...new Set(doctors.map((doctor) => doctor.specialization).filter(Boolean))].sort(), [doctors])
  const filteredUsers = useMemo(() => users.filter((item) =>
    `${item.name} ${item.email} ${item.role} ${item.specialization}`.toLowerCase().includes(userSearch.trim().toLowerCase()),
  ), [users, userSearch])
  const filteredAppointments = useMemo(() => appointments.filter((item) =>
    `${item.patient?.name || ""} ${item.patient?.email || ""} ${item.doctor?.name || ""} ${item.status || ""}`.toLowerCase().includes(appointmentSearch.trim().toLowerCase()),
  ), [appointments, appointmentSearch])

  async function mutate(key, operation, successMessage = "") {
    setBusyKey(key)
    setActionError("")
    setNotice("")
    try {
      await operation()
      if (successMessage) setNotice(successMessage)
      setRefreshKey((value) => value + 1)
    } catch (error) {
      setActionError(error.message)
    } finally {
      setBusyKey("")
    }
  }

  async function bookAppointment(form) {
    setModalBusy(true)
    setModalError("")
    try {
      await api("/appointments", { token, method: "POST", body: { ...form, doctor: selectedDoctor._id } })
      setSelectedDoctor(null)
      setNotice(`Appointment request sent to ${selectedDoctor.name}.`)
      setRefreshKey((value) => value + 1)
    } catch (error) {
      setModalError(error.message)
    } finally {
      setModalBusy(false)
    }
  }

  async function createDoctor(form) {
    setModalBusy(true)
    setModalError("")
    try {
      await api("/admin/doctors", { token, method: "POST", body: form })
      setShowDoctorModal(false)
      setNotice(`${form.name} has been added to the clinic.`)
      setRefreshKey((value) => value + 1)
    } catch (error) {
      setModalError(error.message)
    } finally {
      setModalBusy(false)
    }
  }

  function navigate(page) {
    setActivePage(page)
    setActionError("")
    setNotice("")
  }

  const upcomingAppointments = appointments.filter((item) =>
    (item.status === "pending" || item.status === "approved")
      && String(item.appointmentDate).slice(0, 10) >= dateToday(),
  )
  const pendingCount = appointments.filter((item) => item.status === "pending").length
  const roleNav = navigation[user.role] || navigation.patient
  const pageName = roleNav.find((item) => item.key === activePage)?.label || "Overview"

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><span className="brand-mark"><Icon name="spark" size={19} /></span><span>careflow<span className="brand-period">.</span></span></div>
        <div className="sidebar-clinic"><span className="clinic-avatar"><Icon name="stethoscope" size={18} /></span><span><strong>Willow & Sage</strong><small>Community clinic</small></span><Icon name="chevron" size={15} /></div>
        <span className="nav-caption">WORKSPACE</span>
        <nav className="side-nav" aria-label="Main navigation">
          {roleNav.map((item) => <button key={item.key} type="button" className={activePage === item.key ? "side-nav__item is-active" : "side-nav__item"} onClick={() => navigate(item.key)}><Icon name={item.icon} size={19} /><span>{item.label}</span>{item.key === "requests" && pendingCount > 0 && <span className="nav-count">{pendingCount}</span>}</button>)}
        </nav>
        <div className="sidebar-spacer" />
        <div className="sidebar-care-card"><span className="care-card-icon"><Icon name="spark" size={19} /></span><strong>Care starts<br />with connection.</strong><p>A little support goes a long way.</p><span className="care-card-flower">✳</span></div>
        <div className="sidebar-profile">
          <Avatar name={user.name} tone={2} />
          <span className="sidebar-profile__text"><strong>{user.name}</strong><small>{roleNames[user.role]}</small></span>
          <button type="button" className="icon-button logout-button" title="Sign out" aria-label="Sign out" onClick={signOut}><Icon name="logout" size={18} /></button>
        </div>
      </aside>

      <main className="main-panel">
        <header className="topbar">
          <div className="breadcrumb"><span>Workspace</span><Icon name="chevron" size={15} /><strong>{pageName}</strong></div>
          <div className="topbar__right"><span className="today-label"><Icon name="calendar" size={16} />{formatDate(dateToday())}</span><span className="topbar-divider" /><Avatar name={user.name} tone={2} /></div>
        </header>
        <div className="dashboard-content">
          <div className="greeting-row"><div><p className="date-greeting">{new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</p><p className="welcome-line">A little better, <em>every day.</em></p></div><span className="greeting-spark"><Icon name="spark" size={23} /></span></div>

          {notice && <div className="notice-banner" role="status"><Icon name="check" size={18} />{notice}<button type="button" aria-label="Dismiss message" onClick={() => setNotice("")}><Icon name="close" size={16} /></button></div>}
          {actionError && <div className="form-alert dashboard-alert" role="alert">{actionError}<button type="button" aria-label="Dismiss error" onClick={() => setActionError("")}><Icon name="close" size={16} /></button></div>}
          {loadError && <div className="form-alert dashboard-alert" role="alert">{loadError}<button type="button" className="text-button" onClick={() => setRefreshKey((value) => value + 1)}>Try again</button></div>}

          {loadError && appointments.length === 0 && doctors.length === 0 && users.length === 0 ? (
            <EmptyState icon="spark" title="We couldn't load your care space." detail="Check your connection and try again. Your account is safe." action="Try again" onAction={() => setRefreshKey((value) => value + 1)} />
          ) : loading && appointments.length === 0 && (user.role !== "patient" || doctors.length === 0) ? (
            <div className="content-loading"><span className="loader" /><span>Loading your workspace…</span></div>
          ) : (
            <>
              {user.role === "patient" && (
                <PatientPages
                  page={activePage}
                  onNavigate={navigate}
                  appointments={appointments}
                  upcoming={upcomingAppointments}
                  doctors={filteredDoctors}
                  allDoctors={doctors}
                  search={doctorSearch}
                  setSearch={setDoctorSearch}
                  specialization={specializationFilter}
                  setSpecialization={setSpecializationFilter}
                  specializations={specializations}
                  onBook={setSelectedDoctor}
                  onCancel={(id) => mutate(id, () => api(`/appointments/${id}/cancel`, { token, method: "PATCH" }), "Your appointment request was cancelled.")}
                  busyKey={busyKey}
                />
              )}
              {user.role === "doctor" && (
                <DoctorPages
                  page={activePage}
                  onNavigate={navigate}
                  user={user}
                  appointments={appointments}
                  pending={pendingCount}
                  onStatus={(id, status) => mutate(id, () => api(`/appointments/${id}/status`, { token, method: "PATCH", body: { status } }), `Appointment ${status}.`)}
                  busyKey={busyKey}
                />
              )}
              {user.role === "admin" && (
                <AdminPages
                  page={activePage}
                  onNavigate={navigate}
                  user={user}
                  stats={stats}
                  users={filteredUsers}
                  allUsers={users}
                  appointments={filteredAppointments}
                  search={userSearch}
                  setSearch={setUserSearch}
                  appointmentSearch={appointmentSearch}
                  setAppointmentSearch={setAppointmentSearch}
                  onAddDoctor={() => { setModalError(""); setShowDoctorModal(true) }}
                  onToggle={(item) => mutate(item._id, () => api(`/admin/users/${item._id}/status`, { token, method: "PATCH", body: { isActive: !item.isActive } }), `${item.name}'s account is now ${item.isActive ? "inactive" : "active"}.`)}
                  onDelete={(item) => {
                    if (window.confirm(`Permanently remove ${item.name} and their related appointments?`)) {
                      mutate(item._id, () => api(`/admin/users/${item._id}`, { token, method: "DELETE" }), `${item.name} was removed from the clinic.`)
                    }
                  }}
                  busyKey={busyKey}
                />
              )}
            </>
          )}
        </div>
        <footer className="dashboard-footer"><span>© 2026 Careflow Health</span><span>Made for better care <span className="footer-heart">♥</span></span></footer>
      </main>
      {selectedDoctor && <BookModal doctor={selectedDoctor} onClose={() => setSelectedDoctor(null)} onSubmit={bookAppointment} busy={modalBusy} error={modalError} />}
      {showDoctorModal && <DoctorModal onClose={() => setShowDoctorModal(false)} onSubmit={createDoctor} busy={modalBusy} error={modalError} />}
    </div>
  )
}

function PatientPages({ page, onNavigate, appointments, upcoming, doctors, allDoctors, search, setSearch, specialization, setSpecialization, specializations, onBook, onCancel, busyKey }) {
  const [appointmentTab, setAppointmentTab] = useState("all")
  const visibleAppointments = page === "overview" ? upcoming.slice(0, 3) : appointments.filter((item) => appointmentTab === "all" || item.status === appointmentTab)
  return (
    <>
      {page === "overview" && <>
        <PageTitle eyebrow="YOUR HEALTH, YOUR WAY" title="Your care overview" detail="Everything you need for your next step, all in one place." action="Find a doctor" onAction={() => onNavigate("doctors")} />
        <div className="stats-grid">
          <StatCard label="Upcoming visits" value={upcoming.length} note="Confirmed & requested" icon="calendar" tone="sage" />
          <StatCard label="Awaiting confirmation" value={appointments.filter((item) => item.status === "pending").length} note="We'll keep you posted" icon="clock" tone="amber" />
          <StatCard label="Care team" value={allDoctors.length} note="Doctors ready to help" icon="users" tone="lavender" />
        </div>
        <section className="content-section">
          <div className="section-heading"><div><span className="eyebrow">YOUR NEXT STEPS</span><h2>Upcoming appointments</h2></div><button type="button" className="text-button" onClick={() => onNavigate("appointments")}>See all <Icon name="arrow" size={15} /></button></div>
          {visibleAppointments.length ? <div className="appointment-list">{visibleAppointments.map((item, index) => <AppointmentItem key={item._id} appointment={item} role="patient" index={index} onCancel={onCancel} busyKey={busyKey} />)}</div> : <EmptyState title="A clear calendar is a good start." detail="When you're ready, find a doctor and request your first visit." icon="calendar" action="Explore doctors" onAction={() => onNavigate("doctors")} />}
        </section>
        <section className="content-section">
          <div className="section-heading"><div><span className="eyebrow">HERE FOR YOU</span><h2>Meet your care team</h2></div><button type="button" className="text-button" onClick={() => onNavigate("doctors")}>View all doctors <Icon name="arrow" size={15} /></button></div>
          {allDoctors.length ? <div className="doctor-grid">{allDoctors.slice(0, 3).map((doctor, index) => <DoctorCard key={doctor._id} doctor={doctor} index={index} onBook={onBook} />)}</div> : <EmptyState icon="stethoscope" title="Your care team is growing." detail="No doctors are available right now. Please check again soon." />}
        </section>
      </>}
      {page === "doctors" && <>
        <PageTitle eyebrow="PERSONALIZED CARE" title="Find your doctor" detail="Meet the people who make feeling better their life's work." />
        <div className="filter-toolbar">
          <SearchBox value={search} onChange={setSearch} placeholder="Search by name or specialty" />
          <label className="select-filter"><Icon name="filter" size={17} /><select value={specialization} onChange={(event) => setSpecialization(event.target.value)} aria-label="Filter by specialization"><option value="">All specializations</option>{specializations.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
        </div>
        <div className="results-caption"><span>{doctors.length} {doctors.length === 1 ? "doctor" : "doctors"} {search || specialization ? "found" : "available"}</span><span>Sorted by name</span></div>
        {doctors.length ? <div className="doctor-grid doctor-grid--wide">{doctors.map((doctor, index) => <DoctorCard key={doctor._id} doctor={doctor} index={index} onBook={onBook} />)}</div> : <EmptyState icon="search" title={allDoctors.length ? "No doctors match that search." : "No doctors are available yet."} detail={allDoctors.length ? "Try another name or specialty." : "Your clinic administrator can add doctors to the directory."} action={allDoctors.length ? "Clear filters" : undefined} onAction={() => { setSearch(""); setSpecialization("") }} />}
      </>}
      {page === "appointments" && <>
        <PageTitle eyebrow="YOUR CARE JOURNEY" title="My appointments" detail="Keep track of every visit, past and upcoming." action="Book a visit" onAction={() => onNavigate("doctors")} />
        <div className="tabs-row" role="tablist" aria-label="Appointment status filter">{["all", "pending", "approved", "rejected", "cancelled"].map((item) => <button type="button" role="tab" aria-selected={appointmentTab === item} key={item} className={appointmentTab === item ? "is-selected" : ""} onClick={() => setAppointmentTab(item)}>{item === "all" ? "All visits" : `${item[0].toUpperCase()}${item.slice(1)}`}</button>)}</div>
        {visibleAppointments.length ? <div className="appointment-list">{visibleAppointments.map((item, index) => <AppointmentItem key={item._id} appointment={item} role="patient" index={index} onCancel={onCancel} busyKey={busyKey} />)}</div> : <EmptyState title="Nothing here just yet." detail="Your appointments will appear here once you book a visit." icon="calendar" action="Find a doctor" onAction={() => onNavigate("doctors")} />}
      </>}
    </>
  )
}

function DoctorPages({ page, onNavigate, user, appointments, pending, onStatus, busyKey }) {
  const [tab, setTab] = useState("pending")
  const visible = page === "overview" ? appointments.filter((item) => item.status === "pending").slice(0, 3) : appointments.filter((item) => tab === "all" || item.status === tab)
  return (
    <>
      {page === "overview" && <>
        <PageTitle eyebrow="YOUR PRACTICE" title={`Good morning, ${user.name.split(" ")[0]}.`} detail="Here's what's happening with your patients today." action="View requests" onAction={() => onNavigate("requests")} />
        <div className="doctor-profile-strip"><Avatar name={user.name} tone={1} large /><div><span className="eyebrow">YOUR PROFILE</span><strong>{user.name}</strong><span>{user.specialization || "Medical professional"}{user.experience ? ` · ${user.experience} years of experience` : ""}</span></div><span className="profile-verified"><Icon name="check" size={15} /> Active</span></div>
        <div className="stats-grid">
          <StatCard label="Total appointments" value={appointments.length} note="Across all time" icon="calendar" tone="sage" />
          <StatCard label="Awaiting your review" value={pending} note="Patients waiting to hear" icon="clock" tone="amber" />
          <StatCard label="Approved visits" value={appointments.filter((item) => item.status === "approved").length} note="On your calendar" icon="check" tone="lavender" />
        </div>
        <section className="content-section"><div className="section-heading"><div><span className="eyebrow">NEEDS YOUR ATTENTION</span><h2>Appointment requests</h2></div><button type="button" className="text-button" onClick={() => onNavigate("requests")}>All requests <Icon name="arrow" size={15} /></button></div>
          {visible.length ? <div className="appointment-list">{visible.map((item, index) => <AppointmentItem key={item._id} appointment={item} role="doctor" index={index} onStatus={onStatus} busyKey={busyKey} />)}</div> : <EmptyState title="You're all caught up." detail="New appointment requests from your patients will show up here." icon="check" />}
        </section>
      </>}
      {page === "requests" && <>
        <PageTitle eyebrow="PATIENT CARE" title="Appointment requests" detail="Review requests and keep your patients moving forward." />
        <div className="tabs-row" role="tablist" aria-label="Appointment status filter">{["pending", "approved", "rejected", "cancelled", "all"].map((item) => <button type="button" role="tab" aria-selected={tab === item} key={item} className={tab === item ? "is-selected" : ""} onClick={() => setTab(item)}>{item === "all" ? "All" : `${item[0].toUpperCase()}${item.slice(1)}`}</button>)}</div>
        {visible.length ? <div className="appointment-list">{visible.map((item, index) => <AppointmentItem key={item._id} appointment={item} role="doctor" index={index} onStatus={onStatus} busyKey={busyKey} />)}</div> : <EmptyState title="No appointments in this view." detail="Requests from patients will appear here." icon="calendar" />}
      </>}
    </>
  )
}

function AdminPages({ page, onNavigate, user, stats, users, allUsers, appointments, search, setSearch, appointmentSearch, setAppointmentSearch, onAddDoctor, onToggle, onDelete, busyKey }) {
  return (
    <>
      {page === "overview" && <>
        <PageTitle eyebrow="CLINIC AT A GLANCE" title={`Good day, ${user.name.split(" ")[0]}.`} detail="Your clinic is in good hands. Here's the latest." />
        <div className="stats-grid stats-grid--four">
          <StatCard label="Registered patients" value={stats.patients ?? "—"} note="Across the clinic" icon="users" tone="sage" />
          <StatCard label="Medical team" value={stats.doctors ?? "—"} note="Active & ready to care" icon="stethoscope" tone="lavender" />
          <StatCard label="Total appointments" value={stats.appointments ?? "—"} note="All appointment requests" icon="calendar" tone="blue" />
          <StatCard label="Awaiting review" value={stats.pending ?? "—"} note="Pending doctor response" icon="clock" tone="amber" />
        </div>
        <div className="admin-overview-grid">
          <section className="content-section"><div className="section-heading"><div><span className="eyebrow">LATEST ACTIVITY</span><h2>Recent appointments</h2></div><button type="button" className="text-button" onClick={() => onNavigate("appointments")}>View all <Icon name="arrow" size={15} /></button></div>
            {appointments.slice(0, 4).length ? <div className="admin-mini-list">{appointments.slice(0, 4).map((item) => <div className="admin-mini-row" key={item._id}><Avatar name={item.patient?.name} /><span><strong>{item.patient?.name || "Patient"}</strong><small>with {item.doctor?.name || "Doctor"}</small></span><StatusBadge status={item.status} /></div>)}</div> : <EmptyState title="No appointments yet." detail="New bookings will appear here." icon="calendar" />}
          </section>
          <section className="admin-callout"><span className="callout-icon"><Icon name="users" size={20} /></span><span className="eyebrow eyebrow--light">GROWING TOGETHER</span><h2>Build your care team.</h2><p>Bring trusted clinicians into your clinic and make it easier for patients to find the care they need.</p><button className="button button--light" type="button" onClick={onAddDoctor}>Add a doctor<Icon name="arrow" size={16} /></button><span className="callout-flower">✳</span></section>
        </div>
      </>}
      {page === "users" && <>
        <PageTitle eyebrow="PEOPLE & PERMISSIONS" title="Manage users" detail="Care for the people behind every appointment." action="Add a doctor" onAction={onAddDoctor} />
        <div className="list-toolbar"><SearchBox value={search} onChange={setSearch} placeholder="Search by name, email or role" /><span>{users.length} of {allUsers.length} people</span></div>
        {users.length ? <div className="table-card"><table className="data-table"><thead><tr><th>PERSON</th><th>ROLE</th><th>ACCOUNT</th><th>JOINED</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{users.map((item, index) => <tr key={item._id}><td><div className="table-person"><Avatar name={item.name} tone={index} /><span><strong>{item.name}</strong><small>{item.email}</small></span></div></td><td><span className={`role-pill role-pill--${item.role}`}>{item.role}</span>{item.role === "doctor" && item.specialization && <small className="table-subtext">{item.specialization}</small>}</td><td><span className={`account-state ${item.isActive ? "is-active" : "is-inactive"}`}><i />{item.isActive ? "Active" : "Inactive"}</span></td><td>{formatDate(item.createdAt, { month: "short", day: "numeric", year: "numeric" })}</td><td>{item.role === "admin" ? <span className="protected-label">Protected</span> : <div className="row-actions"><button type="button" className="button button--tiny button--soft" disabled={busyKey === item._id} onClick={() => onToggle(item)}>{item.isActive ? "Deactivate" : "Activate"}</button><button type="button" className="icon-button danger-action" title={`Delete ${item.name}`} aria-label={`Delete ${item.name}`} disabled={busyKey === item._id} onClick={() => onDelete(item)}><Icon name="trash" size={17} /></button></div>}</td></tr>)}</tbody></table></div> : <EmptyState icon="users" title={allUsers.length ? "No matching users." : "Your clinic is just getting started."} detail={allUsers.length ? "Try changing the search terms." : "Patient and doctor accounts will appear here."} action={!allUsers.length ? "Add your first doctor" : undefined} onAction={onAddDoctor} />}
      </>}
      {page === "appointments" && <>
        <PageTitle eyebrow="CLINIC SCHEDULE" title="All appointments" detail="Every request, decision, and visit across your clinic." />
        <div className="list-toolbar"><SearchBox value={appointmentSearch} onChange={setAppointmentSearch} placeholder="Search by patient, doctor or status" /><span>{appointments.length} appointments</span></div>
        {appointments.length ? <div className="table-card"><table className="data-table"><thead><tr><th>VISIT</th><th>DOCTOR</th><th>DATE & TIME</th><th>STATUS</th></tr></thead><tbody>{appointments.map((item, index) => <tr key={item._id}><td><div className="table-person"><Avatar name={item.patient?.name} tone={index} /><span><strong>{item.patient?.name || "Patient"}</strong><small>{item.patient?.email || "—"}</small></span></div></td><td><span className="doctor-table-name">{item.doctor?.name || "Doctor"}</span><small className="table-subtext">{item.doctor?.specialization || "—"}</small></td><td><span>{formatDate(item.appointmentDate)}</span><small className="table-subtext">{item.appointmentTime}</small></td><td><StatusBadge status={item.status} /></td></tr>)}</tbody></table></div> : <EmptyState icon="calendar" title="No appointments found." detail="New appointment requests will show up here." />}
      </>}
    </>
  )
}
