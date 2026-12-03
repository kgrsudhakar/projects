
import { useEffect, useState } from 'react'
import axios from 'axios'
import {
  Users, UserCheck, Building2, Search, Plus, Pencil,
  Trash2, ChevronLeft, ChevronRight, ArrowUpDown, X,
  RefreshCw,
} from 'lucide-react'

const api = axios.create({ baseURL: 'http://127.0.0.1:8000/api' })

const initialForm = {
  name: '',
  email: '',
  department: 'Engineering',
  designation: '',
  active: true,
}

const departments = [
  'Engineering', 'Human Resources', 'Finance',
  'Marketing', 'Operations',
]

export default function App() {
  const [employees, setEmployees] = useState([])
  const [stats, setStats] = useState({
    total_employees: 0,
    active_employees: 0,
    departments: [],
  })

  const [search, setSearch] = useState('')
  const [department, setDepartment] = useState('')
  const [active, setActive] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [sortBy, setSortBy] = useState('id')
  const [order, setOrder] = useState('asc')
  const [pagination, setPagination] = useState({
    total: 0, total_pages: 0,
  })

  const [form, setForm] = useState(initialForm)
  const [editingId, setEditingId] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    let cancelled = false

    const timer = setTimeout(async () => {
      setLoading(true)
      try {
        const params = {
          search,
          department,
          page,
          page_size: pageSize,
          sort_by: sortBy,
          order,
        }
        if (active !== '') params.active = active

        const [employeeRes, statsRes] = await Promise.all([
          api.get('/employees', { params }),
          api.get('/dashboard/stats'),
        ])

        if (cancelled) return
        setEmployees(employeeRes.data.items)
        setPagination({
          total: employeeRes.data.total,
          total_pages: employeeRes.data.total_pages,
        })
        setStats(statsRes.data)
        setError('')
      } catch (err) {
        if (!cancelled) {
          setError(
            err.response?.data?.detail ||
            'Unable to load data. Check FastAPI and PostgreSQL.'
          )
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }, 250)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [search, department, active, page, pageSize, sortBy, order, refresh])

  function changeFilter(setter, value) {
    setter(value)
    setPage(1)
  }

  function openCreateForm() {
    setEditingId(null)
    setForm(initialForm)
    setError('')
    setShowForm(true)
  }

  function openEditForm(employee) {
    setEditingId(employee.id)
    setForm({
      name: employee.name,
      email: employee.email,
      department: employee.department,
      designation: employee.designation,
      active: employee.active,
    })
    setError('')
    setShowForm(true)
  }

  async function saveEmployee(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')

    try {
      if (editingId !== null) {
        await api.put(`/employees/${editingId}`, form)
        setNotice('Employee updated successfully.')
      } else {
        await api.post('/employees', form)
        setNotice('Employee created successfully.')
      }

      setShowForm(false)
      setEditingId(null)
      setForm(initialForm)
      setPage(1)
      setRefresh(value => value + 1)
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Unable to save employee. Please try again.'
      )
    } finally {
      setSaving(false)
    }
  }

  async function deleteEmployee(employee) {
    if (!window.confirm(`Delete ${employee.name}?`)) return

    setError('')
    setNotice('')
    try {
      await api.delete(`/employees/${employee.id}`)
      setNotice('Employee deleted successfully.')

      // If the current page becomes empty, move back one page.
      if (employees.length === 1 && page > 1) {
        setPage(value => value - 1)
      } else {
        setRefresh(value => value + 1)
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Unable to delete employee.')
    }
  }

  function toggleSort(field) {
    if (sortBy === field) {
      setOrder(value => value === 'asc' ? 'desc' : 'asc')
    } else {
      setSortBy(field)
      setOrder('asc')
    }
    setPage(1)
  }

  const cards = [
    { label: 'Total employees', value: stats.total_employees, icon: Users },
    { label: 'Active employees', value: stats.active_employees, icon: UserCheck },
    { label: 'Departments', value: stats.departments.length, icon: Building2 },
  ]

  const headers = [
    ['name', 'Employee'],
    ['email', 'Email'],
    ['department', 'Department'],
    ['designation', 'Designation'],
  ]

  return (
    <div className="min-h-screen md:flex">
      <aside className="bg-slate-950 p-6 text-white md:min-h-screen md:w-64">
        <div className="mb-10 flex items-center gap-3 text-xl font-bold">
          <div className="rounded-xl bg-blue-600 p-2"><Users size={22} /></div>
          PeopleDesk
        </div>
        <div className="rounded-xl bg-blue-600 px-4 py-3 font-medium">
          Dashboard
        </div>
        <p className="mt-8 text-xs uppercase tracking-widest text-slate-400">
          Workspace
        </p>
        <p className="mt-4 text-sm text-slate-300">Employee Management</p>
      </aside>

      <main className="min-w-0 flex-1 p-5 md:p-9">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm text-slate-500">Workspace / Overview</p>
            <h1 className="mt-2 text-3xl font-bold">Employee Dashboard</h1>
            <p className="mt-2 text-slate-500">
              Manage your people and organization.
            </p>
          </div>
          <button onClick={openCreateForm}
            className="rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-700">
            <Plus className="mr-2 inline" size={18} /> Add Employee
          </button>
        </header>

        {error && (
          <div role="alert" className="mb-4 rounded-xl bg-red-50 p-4 text-red-700">
            {error}
          </div>
        )}
        {notice && (
          <div role="status" className="mb-4 rounded-xl bg-emerald-50 p-4 text-emerald-800">
            {notice}
            <button className="ml-3 underline" onClick={() => setNotice('')}>Dismiss</button>
          </div>
        )}

        <section className="mb-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {cards.map(({ label, value, icon: Icon }) => (
            <div key={label} className="rounded-2xl border bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-500">{label}</p>
                <div className="rounded-xl bg-blue-50 p-3 text-blue-700">
                  <Icon size={22} />
                </div>
              </div>
              <p className="mt-5 text-3xl font-bold">{value}</p>
            </div>
          ))}
        </section>

        {showForm && (
          <form onSubmit={saveEmployee}
            className="mb-8 rounded-2xl border bg-white p-6 shadow-sm">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl font-semibold">
                {editingId !== null ? 'Edit Employee' : 'Add Employee'}
              </h2>
              <button type="button" onClick={() => setShowForm(false)}
                aria-label="Close form"><X /></button>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <input required minLength={2} maxLength={100}
                placeholder="Full name" className="rounded-xl border p-3"
                value={form.name}
                onChange={e => setForm({ ...form, name: e.target.value })} />
              <input required type="email" maxLength={255}
                placeholder="Email address" className="rounded-xl border p-3"
                value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })} />
              <select className="rounded-xl border p-3" value={form.department}
                onChange={e => setForm({ ...form, department: e.target.value })}>
                {departments.map(d => <option key={d}>{d}</option>)}
              </select>
              <input required minLength={2} maxLength={100}
                placeholder="Designation" className="rounded-xl border p-3"
                value={form.designation}
                onChange={e => setForm({ ...form, designation: e.target.value })} />
            </div>

            <label className="mt-4 flex items-center gap-2 text-sm">
              <input type="checkbox" checked={form.active}
                onChange={e => setForm({ ...form, active: e.target.checked })} />
              Active employee
            </label>

            <div className="mt-5 flex gap-3">
              <button disabled={saving}
                className="rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white disabled:opacity-50">
                {saving ? 'Saving...' : 'Save Employee'}
              </button>
              <button type="button" onClick={() => setShowForm(false)}
                className="rounded-xl border px-5 py-3">Cancel</button>
            </div>
          </form>
        )}

        <section className="overflow-hidden rounded-2xl border bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b p-5">
            <div>
              <h2 className="text-xl font-semibold">Employees</h2>
              <p className="mt-1 text-sm text-slate-500">
                {pagination.total} matching records
              </p>
            </div>
            <button onClick={() => setRefresh(value => value + 1)}
              title="Refresh records" className="rounded-lg border p-2">
              <RefreshCw size={18} />
            </button>
          </div>

          <div className="grid gap-3 border-b p-5 md:grid-cols-3">
            <div className="flex items-center gap-2 rounded-xl border px-3">
              <Search size={18} className="text-slate-400" />
              <input value={search}
                onChange={e => changeFilter(setSearch, e.target.value)}
                placeholder="Search name or email"
                className="min-w-0 flex-1 py-3 outline-none" />
            </div>
            <select value={department}
              onChange={e => changeFilter(setDepartment, e.target.value)}
              className="rounded-xl border px-3 py-3">
              <option value="">All departments</option>
              {departments.map(d => <option key={d}>{d}</option>)}
            </select>
            <select value={active}
              onChange={e => changeFilter(setActive, e.target.value)}
              className="rounded-xl border px-3 py-3">
              <option value="">All statuses</option>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  {headers.map(([field, label]) => (
                    <th key={field} className="whitespace-nowrap px-5 py-4">
                      <button onClick={() => toggleSort(field)}
                        className="flex items-center gap-2 font-semibold">
                        {label}
                        <ArrowUpDown size={14}
                          className={sortBy === field ? 'text-blue-600' : ''} />
                        {sortBy === field && (order === 'asc' ? '↑' : '↓')}
                      </button>
                    </th>
                  ))}
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr><td colSpan="6" className="p-10 text-center">Loading...</td></tr>
                ) : employees.length === 0 ? (
                  <tr><td colSpan="6" className="p-10 text-center text-slate-500">
                    No employees found.
                  </td></tr>
                ) : employees.map(employee => (
                  <tr key={employee.id} className="hover:bg-slate-50">
                    <td className="whitespace-nowrap px-5 py-4 font-semibold">{employee.name}</td>
                    <td className="whitespace-nowrap px-5 py-4">{employee.email}</td>
                    <td className="whitespace-nowrap px-5 py-4">{employee.department}</td>
                    <td className="whitespace-nowrap px-5 py-4">{employee.designation}</td>
                    <td className="px-5 py-4">
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        employee.active
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}>
                        {employee.active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex gap-2">
                        <button onClick={() => openEditForm(employee)}
                          aria-label={`Edit ${employee.name}`}
                          className="rounded-lg p-2 text-blue-700 hover:bg-blue-50">
                          <Pencil size={17} />
                        </button>
                        <button onClick={() => deleteEmployee(employee)}
                          aria-label={`Delete ${employee.name}`}
                          className="rounded-lg p-2 text-red-600 hover:bg-red-50">
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t p-5">
            <div className="flex items-center gap-2 text-sm text-slate-600">
              <span>Rows per page</span>
              <select value={pageSize}
                onChange={e => {
                  setPageSize(Number(e.target.value))
                  setPage(1)
                }}
                className="rounded-lg border p-2">
                {[5, 10, 20, 50, 100].map(n =>
                  <option key={n} value={n}>{n}</option>
                )}
              </select>
              <span>· Total: {pagination.total}</span>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-sm text-slate-600">
                Page {page} of {Math.max(1, pagination.total_pages)}
              </span>
              <button disabled={page <= 1 || loading}
                onClick={() => setPage(p => p - 1)}
                className="rounded-lg border p-2 disabled:opacity-40"
                aria-label="Previous page">
                <ChevronLeft size={18} />
              </button>
              <button disabled={page >= pagination.total_pages || loading}
                onClick={() => setPage(p => p + 1)}
                className="rounded-lg border p-2 disabled:opacity-40"
                aria-label="Next page">
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}