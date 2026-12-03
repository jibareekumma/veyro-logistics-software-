

import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"

import AdminHeader from "./AdminHeader.jsx"
import { getStoredUser, parseErrors } from "../../api/auth"
import {
    getCustomers,
    getCustomerStats,
    getCustomer,
    getCustomerShipments,
    suspendCustomer,
    activateCustomer,
    deleteCustomer,
    notifyCustomer,
} from "../../api/admin"
import "../../stylings/admin-stylings/AdminDashboard.scss"
import "../../stylings/admin-stylings/CustomerManagement.scss"
import "../../stylings/admin-stylings/CustomerActions.scss"

import totalCustomers from "../../assets/icons/total-admin.png"
import newCustomers from "../../assets/icons/add-admin.png"
import activeCustomers from "../../assets/icons/active-customers.png"
import pauseIcon from "../../assets/icons/pause.png"

import searchIcon from "../../assets/icons/search-icon.png"
import dots from "../../assets/icons/3dots.png"
import forwardIcon from "../../assets/icons/forward.png"
import previousIcon from "../../assets/icons/previous.png"
import shipmentIcon from "../../assets/icons/nav-shipments.png"
import calendar from "../../assets/icons/calendar2.png"
import downArr from "../../assets/icons/chevron-down.png"
import bellIcon from "../../assets/icons/bell-icon.png"
import suspendIcon from "../../assets/icons/other.png"
import deleteIcon from "../../assets/icons/delete.png"


const DATE_FILTERS = {
    'All Registration Dates': '',
    'Last 7 days': '7',
    'Last 30 days': '30',
    'Last 90 days': '90',
}

const MANAGE_ROLES = ['support', 'operations', 'super_admin']

const formatDate = function(value, fallback = ''){
    if (!value) return fallback
    return new Date(value).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })
}

const formatCount = function(value){
    if (value === null || value === undefined) return '—'
    return Number(value).toLocaleString()
}

const statusLabel = function(value){
    if (!value) return ''
    return value.charAt(0).toUpperCase() + value.slice(1)
}

const Avatar = function({ customer, large }){
    return (
        <span className={`avatar${large ? ' large' : ''}`}>
            {customer.avatar ? <img src={customer.avatar} alt={customer.full_name} /> : customer.initials}
        </span>
    )
}


const CustomerManagement = function(){

    const navigate = useNavigate()
    const user = getStoredUser()
    const canManage = Boolean(user && MANAGE_ROLES.includes(user.role))
    const canDelete = Boolean(user && user.role === 'super_admin')

    const tabs = ['Recent Shipments', 'Account Activity', 'Addresses']

    const [stats, setStats] = useState(null)
    const [customers, setCustomers] = useState([])
    const [count, setCount] = useState(0)
    const [numPages, setNumPages] = useState(1)
    const [pageSize, setPageSize] = useState(10)
    const [listLoading, setListLoading] = useState(true)
    const [listError, setListError] = useState('')
    const [reloadKey, setReloadKey] = useState(0)

    const [search, setSearch] = useState('')
    const [debouncedSearch, setDebouncedSearch] = useState('')
    const [statusFilter, setStatusFilter] = useState('All Statuses')
    const [dateFilter, setDateFilter] = useState('All Registration Dates')
    const [page, setPage] = useState(1)

    const [selectedId, setSelectedId] = useState(null)
    const [detail, setDetail] = useState(null)
    const [detailLoading, setDetailLoading] = useState(false)
    const [activeTab, setActiveTab] = useState('Recent Shipments')

    const [modal, setModal] = useState('')
    const [modalShipments, setModalShipments] = useState([])
    const [modalLoading, setModalLoading] = useState(false)
    const [notifyForm, setNotifyForm] = useState({ title: '', message: '' })
    const [actionErrors, setActionErrors] = useState({})
    const [acting, setActing] = useState(false)
    const [notice, setNotice] = useState('')

    const handleLoadError = function(error){
        if (error.status === 401) {
            navigate('/login')
            return true
        }
        if (error.status === 403) {
            navigate('/dashboard')
            return true
        }
        return false
    }

    const loadStats = async function(){
        try {
            setStats(await getCustomerStats())
        } catch (error) {
            handleLoadError(error)
        }
    }

    useEffect(function(){
        loadStats()
    }, [reloadKey])

    useEffect(function(){
        const timer = setTimeout(function(){
            setDebouncedSearch(search.trim())
            setPage(1)
        }, 350)
        return function(){ clearTimeout(timer) }
    }, [search])

    useEffect(function(){
        let active = true
        const load = async function(){
            setListLoading(true)
            setListError('')
            const params = { page }
            if (debouncedSearch) params.search = debouncedSearch
            if (statusFilter !== 'All Statuses') params.status = statusFilter.toLowerCase()
            if (DATE_FILTERS[dateFilter]) params.joined = DATE_FILTERS[dateFilter]
            try {
                const data = await getCustomers(params)
                if (!active) return
                setCustomers(data.results)
                setCount(data.count)
                setNumPages(data.num_pages)
                setPageSize(data.page_size)
                if (data.page !== page) setPage(data.page)
                setSelectedId(function(current){
                    if (current) return current
                    return data.results.length ? data.results[0].id : null
                })
            } catch (error) {
                if (active && !handleLoadError(error)) {
                    setListError('Could not load customers. Please try again.')
                }
            } finally {
                if (active) setListLoading(false)
            }
        }
        load()
        return function(){ active = false }
    }, [page, debouncedSearch, statusFilter, dateFilter, reloadKey])

    useEffect(function(){
        if (!selectedId) {
            setDetail(null)
            return
        }
        let active = true
        const load = async function(){
            setDetailLoading(true)
            try {
                const data = await getCustomer(selectedId)
                if (active) setDetail(data)
            } catch (error) {
                if (active && !handleLoadError(error)) setDetail(null)
            } finally {
                if (active) setDetailLoading(false)
            }
        }
        load()
        return function(){ active = false }
    }, [selectedId, reloadKey])

    const flash = function(message){
        setNotice(message)
        setTimeout(function(){ setNotice('') }, 3000)
    }

    const syncCustomer = function(updated){
        setDetail(updated)
        setCustomers(function(list){
            return list.map(function(item){
                return item.id === updated.id ? { ...item, status: updated.status } : item
            })
        })
        loadStats()
    }

    const handleSearch = function(e){
        setSearch(e.target.value)
    }

    const handleStatus = function(e){
        setStatusFilter(e.target.value)
        setPage(1)
    }

    const handleDate = function(e){
        setDateFilter(e.target.value)
        setPage(1)
    }

    const handlePage = function(number){
        setPage(Math.min(numPages, Math.max(1, number)))
    }

    const closeModal = function(){
        if (acting) return
        setModal('')
        setActionErrors({})
    }

    const openProfile = function(e){
        e.preventDefault()
        if (!detail) return
        setActionErrors({})
        setModal('profile')
    }

    const openNotify = function(){
        setNotifyForm({ title: '', message: '' })
        setActionErrors({})
        setModal('notify')
    }

    const openShipments = async function(){
        if (!detail) return
        setActionErrors({})
        setModalShipments([])
        setModalLoading(true)
        setModal('shipments')
        try {
            setModalShipments(await getCustomerShipments(detail.id))
        } catch (error) {
            if (!handleLoadError(error)) {
                setActionErrors({ general: 'Could not load shipments.' })
            }
        } finally {
            setModalLoading(false)
        }
    }

    const handleNotifyChange = function(e){
        setNotifyForm({ ...notifyForm, [e.target.name]: e.target.value })
    }

    const handleNotifySubmit = async function(e){
        e.preventDefault()
        if (acting) return
        setActionErrors({})
        setActing(true)
        try {
            await notifyCustomer(detail.id, notifyForm)
            setModal('')
            flash('Notification sent.')
        } catch (error) {
            setActionErrors(parseErrors(error))
        } finally {
            setActing(false)
        }
    }

    const runStateChange = async function(makeActive){
        if (acting) return
        setActionErrors({})
        setActing(true)
        try {
            const updated = makeActive ? await activateCustomer(detail.id) : await suspendCustomer(detail.id)
            syncCustomer(updated)
            setModal('')
            flash(makeActive ? 'Account activated.' : 'Account suspended.')
        } catch (error) {
            const errors = parseErrors(error)
            setActionErrors(errors)
            if (makeActive) flash(errors.general || 'Could not activate account.')
        } finally {
            setActing(false)
        }
    }

    const handleStateClick = function(){
        if (!detail) return
        if (detail.status === 'suspended') {
            runStateChange(true)
        } else {
            setActionErrors({})
            setModal('suspend')
        }
    }

    const openDelete = function(){
        if (!detail) return
        setActionErrors({})
        setModal('delete')
    }

    const handleDelete = async function(){
        if (acting) return
        setActionErrors({})
        setActing(true)
        try {
            await deleteCustomer(detail.id)
            setModal('')
            setDetail(null)
            setSelectedId(null)
            setReloadKey(function(key){ return key + 1 })
            flash('Customer deleted.')
        } catch (error) {
            setActionErrors(parseErrors(error))
        } finally {
            setActing(false)
        }
    }

    const openParcel = function(trackingId){
        navigate(`/parcel-dashboard/${trackingId}`)
    }

    const customerStat = [
        {
            id: 1,
            icon: totalCustomers,
            text: "Total Customers",
            numbers: formatCount(stats && stats.total),
        },
        {
            id: 2,
            icon: newCustomers,
            text: "New (7 days)",
            numbers: formatCount(stats && stats.new_7d),
        },
        {
            id: 3,
            icon: activeCustomers,
            text: "Active",
            numbers: formatCount(stats && stats.active),
        },
        {
            id: 4,
            icon: pauseIcon,
            text: "Inactive",
            numbers: formatCount(stats && stats.inactive),
        },
    ]

    const firstPage = Math.max(1, Math.min(page - 1, numPages - 2))
    const lastPage = Math.min(numPages, firstPage + 2)
    const pageNumbers = []
    for (let number = firstPage; number <= lastPage; number++) {
        pageNumbers.push(number)
    }

    const rangeStart = count ? (page - 1) * pageSize + 1 : 0
    const rangeEnd = rangeStart ? rangeStart + customers.length - 1 : 0

    return <>

    <div className="admin-dashboard">

        <div className="admin-main">

            <AdminHeader />

            <div className="admin-content">

                <div className="customer-management-container">

                    <div className="text-container">
                        <h4>Customers</h4>
                        <p>Manage and view all customers</p>
                        <button>
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                width="24"
                                height="24"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <path d="M6 4.75A1.75 1.75 0 0 1 7.75 3h8.5A1.75 1.75 0 0 1 18 4.75V21l-6-4-6 4V4.75Z" />
                            </svg>
                            <span className="label-short">Export</span>
                            <span className="label-full">Export Customers</span>
                        </button>
                    </div>

                    <div className="customer-stats-container">
                        {customerStat.map(function(item){
                            return (
                                <div className="customer-stat-item" key={item.id}>
                                    <span className="stat-icon-wrap">
                                        <img src={item.icon} alt="Stat Item" 
                                        loading="lazy" className="stats-icon"/>
                                    </span>
                                    <p>{item.text}</p>
                                    <h5>{item.numbers}</h5>
                                </div>
                            )
                        })}
                    </div>

                    <div className="customer-search-container">
                        <div className="search-field">
                            <img src={searchIcon} alt="Search Icon" 
                            className="small-icons" />
                            <input
                                type="search"
                                placeholder="Search customers..."
                                value={search}
                                onChange={handleSearch}
                            />
                        </div>

                        <button type="button" className="filter-button">
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                width="24"
                                height="24"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                className="small-icons"
                            >
                                <path d="M3 5h18l-7 8.5V19l-4 2v-7.5L3 5Z" />
                            </svg>
                            Filter
                        </button>

                        <select className="filter-select" value={statusFilter} onChange={handleStatus}>
                            <option>All Statuses</option>
                            <option>Active</option>
                            <option>Inactive</option>
                            <option>Suspended</option>
                        </select>

                        <select className="filter-select" value={dateFilter} onChange={handleDate}>
                            <option>All Registration Dates</option>
                            <option>Last 7 days</option>
                            <option>Last 30 days</option>
                            <option>Last 90 days</option>
                        </select>
                    </div>

                    {listLoading && customers.length === 0 && (
                        <p className="list-message">Loading customers...</p>
                    )}

                    {listError && <p className="list-message">{listError}</p>}

                    {!listLoading && !listError && customers.length === 0 && (
                        <p className="list-message">No customers found.</p>
                    )}

                    <ul className="customer-list">
                        {customers.map(function(item){
                            return (
                                <li
                                    key={item.id}
                                    className="customer-list-item"
                                    onClick={function(){ setSelectedId(item.id) }}
                                >
                                    <Avatar customer={item} />
                                    <div className="customer-list-info">
                                        <strong>{item.full_name}</strong>
                                        <small>{item.email}</small>
                                    </div>
                                    <span className={`status-pill ${item.status}`}>{statusLabel(item.status)}</span>
                                    <img src={dots} alt="Three dots icon"
                                    className="small-icons" />
                                </li>
                            )
                        })}
                    </ul>

                    <div className="customer-table-wrap">
                        <table className="customer-table">
                            <thead>
                                <tr>
                                    <th>Customer</th>
                                    <th>Email</th>
                                    <th>Phone</th>
                                    <th>Status</th>
                                    <th>Joined On</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {customers.map(function(item){
                                    return (
                                        <tr
                                            key={item.id}
                                            className={item.id === selectedId ? 'selected' : ''}
                                            onClick={function(){ setSelectedId(item.id) }}
                                        >
                                            <td>
                                                <div className="customer-cell">
                                                    <Avatar customer={item} />
                                                    <span>{item.full_name}</span>
                                                </div>
                                            </td>
                                            <td>{item.email}</td>
                                            <td>{item.phone || '—'}</td>
                                            <td>
                                                <span className={`status-pill ${item.status}`}>{statusLabel(item.status)}</span>
                                            </td>
                                            <td>{formatDate(item.date_joined)}</td>
                                            <td>
                                               <img src={dots} alt="Three dots icon"
                                               className="small-icons" />
                                            </td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    </div>

                    <div className="customer-pagination">
                        <p>
                            {count
                                ? `Showing ${rangeStart}-${rangeEnd} of ${count.toLocaleString()} customers`
                                : 'Showing 0 customers'}
                        </p>
                        <div className="pager">
                            <button type="button" className="pager-button" disabled={page <= 1} onClick={function(){ handlePage(page - 1) }}>
                                <img src={previousIcon} alt="Pages Icon" 
                                className="small-icons" />
                            </button>
                            {pageNumbers.map(function(number){
                                return (
                                    <button
                                        key={number}
                                        type="button"
                                        className={`pager-button ${page === number ? 'active' : ''}`}
                                        onClick={function(){ handlePage(number) }}
                                    >
                                        {number}
                                    </button>
                                )
                            })}
                            <button type="button" className="pager-button" disabled={page >= numPages} onClick={function(){ handlePage(page + 1) }}>
                                <img src={forwardIcon} alt="Pages Icon" 
                                className="small-icons" />
                            </button>
                        </div>
                    </div>

                    <div className="customer-lower-grid">

                        <section className="customer-details-card">
                            <div className="details-head">
                                <h3>Customer Details</h3>
                                <a href="#view-profile" onClick={openProfile}>
                                    View Full Profile
                                    <img src={forwardIcon} alt="View Profile icon" 
                                    className="small-icons"/>
                                </a>
                            </div>

                            {detail ? (
                                <>
                                    <div className="details-body">
                                        <Avatar customer={detail} large />

                                        <div className="details-identity">
                                            <div className="details-name">
                                                <strong>{detail.full_name}</strong>
                                                <span className={`status-pill ${detail.status}`}>{statusLabel(detail.status)}</span>
                                            </div>
                                            <p>{detail.email}</p>
                                            <p>{detail.phone || '—'}</p>
                                        </div>

                                        <div className="details-metric">
                                            <img src={shipmentIcon} alt="Shipment Icon"
                                            className="small-icons" />
                                            <p>Total Shipments</p>
                                            <strong>{detail.shipments}</strong>
                                        </div>

                                        <div className="details-metric">
                                            <img src={calendar} alt="Calendar Icon"
                                            className="small-icons" />
                                            <p>Last Shipment</p>
                                            <strong>{formatDate(detail.last_shipment, 'None yet')}</strong>
                                        </div>
                                    </div>

                                    <div className="details-tabs">
                                        {tabs.map(function(tab){
                                            return (
                                                <button
                                                    key={tab}
                                                    type="button"
                                                    className={activeTab === tab ? 'active' : ''}
                                                    onClick={function(){ setActiveTab(tab) }}
                                                >
                                                    {tab}
                                                </button>
                                            )
                                        })}
                                    </div>

                                    {activeTab === 'Recent Shipments' && detail.recent_shipments.length > 0 && (
                                        <div className="details-list">
                                            {detail.recent_shipments.map(function(item){
                                                return (
                                                    <div className="info-row" key={item.tracking_id}>
                                                        <img src={shipmentIcon} alt="Shipment Icon"
                                                        className="small-icons" />
                                                        <div>
                                                            <strong>{item.tracking_id}</strong>
                                                            <small>{item.status_label} • {formatDate(item.updated_at)}</small>
                                                        </div>
                                                        <a
                                                            href={`/parcel-dashboard/${item.tracking_id}`}
                                                            onClick={function(e){
                                                                e.preventDefault()
                                                                openParcel(item.tracking_id)
                                                            }}
                                                        >
                                                            View Details
                                                            <img src={downArr} alt="Down Arrow"
                                                            className="small-icons" />
                                                        </a>
                                                    </div>
                                                )
                                            })}
                                        </div>
                                    )}

                                    {activeTab === 'Recent Shipments' && detail.recent_shipments.length === 0 && (
                                        <p className="details-empty">No shipments yet.</p>
                                    )}

                                    {activeTab === 'Account Activity' && (
                                        <div className="details-list">
                                            {detail.activity.map(function(item, index){
                                                return (
                                                    <div className="info-row" key={index}>
                                                        <div>
                                                            <strong>{item.label}</strong>
                                                            <small>{formatDate(item.date)}</small>
                                                        </div>
                                                    </div>
                                                )
                                            })}
                                        </div>
                                    )}

                                    {activeTab === 'Addresses' && detail.addresses.length > 0 && (
                                        <div className="details-list">
                                            {detail.addresses.map(function(item){
                                                return (
                                                    <div className="info-row" key={item.id}>
                                                        <div>
                                                            <strong>{item.category}{item.is_default ? ' • Default' : ''}</strong>
                                                            <small>{item.address_line}, {item.city}, {item.state_province} {item.postal_code}, {item.country}</small>
                                                        </div>
                                                    </div>
                                                )
                                            })}
                                        </div>
                                    )}

                                    {activeTab === 'Addresses' && detail.addresses.length === 0 && (
                                        <p className="details-empty">No saved addresses.</p>
                                    )}
                                </>
                            ) : (
                                <p className="details-empty">
                                    {detailLoading ? 'Loading...' : 'Select a customer to see details.'}
                                </p>
                            )}
                        </section>

                        <section className="quick-actions-card">
                            <h3>Quick Actions</h3>
                            <button type="button" className="action-button primary" disabled={!detail} onClick={openShipments}>
                                <img src={shipmentIcon} alt="Shipment Icon" 
                                className="small-icons"/>
                                View Customer Shipments
                            </button>
                            <button type="button" className="action-button" disabled={!detail || !canManage} onClick={openNotify}>
                                <img src={bellIcon} alt="Notification Icon"
                                className="small-icons" />
                                Send Notification
                            </button>
                            <button type="button" className="action-button" disabled={!detail || !canManage || acting} onClick={handleStateClick}>
                                <img src={suspendIcon} alt="Suspend Icon"
                                className="small-icons" />
                                {detail && detail.status === 'suspended' ? 'Activate Account' : 'Suspend Account'}
                            </button>
                            <button type="button" className="action-button danger" disabled={!detail || !canDelete} onClick={openDelete}>
                                <img src={deleteIcon} alt="Delete Icon" 
                                className="small-icons" id="delete-icon"/>
                                Delete Customer
                            </button>
                        </section>

                    </div>

                    {modal && detail && (
                        <div className="modal-backdrop" onClick={closeModal}>
                            <div className="modal-card" role="dialog" aria-modal="true" onClick={function(e){ e.stopPropagation() }}>

                                {modal === 'profile' && (
                                    <>
                                        <h3>Customer Profile</h3>
                                        <div className="profile-modal-head">
                                            <Avatar customer={detail} large />
                                            <div>
                                                <strong>{detail.full_name}</strong>
                                                <span className={`status-pill ${detail.status}`}>{statusLabel(detail.status)}</span>
                                            </div>
                                        </div>
                                        <dl className="profile-fields">
                                            <div><dt>Email</dt><dd>{detail.email}</dd></div>
                                            <div><dt>Phone</dt><dd>{detail.phone || '—'}</dd></div>
                                            <div><dt>Country</dt><dd>{detail.country || '—'}</dd></div>
                                            <div><dt>Joined</dt><dd>{formatDate(detail.date_joined)}</dd></div>
                                            <div><dt>Total shipments</dt><dd>{detail.shipments}</dd></div>
                                            <div><dt>Last shipment</dt><dd>{formatDate(detail.last_shipment, 'None yet')}</dd></div>
                                        </dl>
                                        <div className="modal-actions">
                                            <button type="button" className="modal-cancel" onClick={closeModal}>Close</button>
                                        </div>
                                    </>
                                )}

                                {modal === 'notify' && (
                                    <form onSubmit={handleNotifySubmit}>
                                        <h3>Send Notification</h3>
                                        <p>To {detail.full_name}</p>
                                        <div className="modal-field">
                                            <label htmlFor="notify-title">Title</label>
                                            <input
                                                id="notify-title"
                                                name="title"
                                                maxLength={150}
                                                value={notifyForm.title}
                                                onChange={handleNotifyChange}
                                            />
                                            {actionErrors.title && <p className="field-error">{actionErrors.title}</p>}
                                        </div>
                                        <div className="modal-field">
                                            <label htmlFor="notify-message">Message</label>
                                            <textarea
                                                id="notify-message"
                                                name="message"
                                                rows={4}
                                                maxLength={255}
                                                value={notifyForm.message}
                                                onChange={handleNotifyChange}
                                            />
                                            {actionErrors.message && <p className="field-error">{actionErrors.message}</p>}
                                        </div>
                                        {actionErrors.general && <p className="field-error">{actionErrors.general}</p>}
                                        <div className="modal-actions">
                                            <button type="button" className="modal-cancel" onClick={closeModal}>Cancel</button>
                                            <button type="submit" className="modal-confirm" disabled={acting}>
                                                {acting ? 'Sending...' : 'Send'}
                                            </button>
                                        </div>
                                    </form>
                                )}

                                {modal === 'shipments' && (
                                    <>
                                        <h3>{detail.full_name}'s Shipments</h3>
                                        {modalLoading && <p>Loading...</p>}
                                        {actionErrors.general && <p className="field-error">{actionErrors.general}</p>}
                                        {!modalLoading && !actionErrors.general && modalShipments.length === 0 && (
                                            <p>No shipments yet.</p>
                                        )}
                                        <div className="details-list">
                                            {modalShipments.map(function(item){
                                                return (
                                                    <button
                                                        type="button"
                                                        className="modal-shipment"
                                                        key={item.tracking_id}
                                                        onClick={function(){ openParcel(item.tracking_id) }}
                                                    >
                                                        <div>
                                                            <strong>{item.tracking_id}</strong>
                                                            <small>{item.origin_city} → {item.destination_city}</small>
                                                            <small>{item.status_label} • {formatDate(item.updated_at)}</small>
                                                        </div>
                                                        <img src={forwardIcon} alt="Open shipment" className="small-icons" />
                                                    </button>
                                                )
                                            })}
                                        </div>
                                        <div className="modal-actions">
                                            <button type="button" className="modal-cancel" onClick={closeModal}>Close</button>
                                        </div>
                                    </>
                                )}

                                {modal === 'suspend' && (
                                    <>
                                        <h3>Suspend account?</h3>
                                        <p>{detail.full_name} will be signed out and unable to log in until you activate the account again.</p>
                                        {actionErrors.general && <p className="field-error">{actionErrors.general}</p>}
                                        <div className="modal-actions">
                                            <button type="button" className="modal-cancel" onClick={closeModal}>Cancel</button>
                                            <button type="button" className="modal-confirm" disabled={acting} onClick={function(){ runStateChange(false) }}>
                                                {acting ? 'Suspending...' : 'Suspend'}
                                            </button>
                                        </div>
                                    </>
                                )}

                                {modal === 'delete' && (
                                    <>
                                        <h3>Delete customer?</h3>
                                        <p>{detail.full_name} will be removed from the customer list and can no longer sign in. Their shipment records are kept.</p>
                                        {actionErrors.general && <p className="field-error">{actionErrors.general}</p>}
                                        <div className="modal-actions">
                                            <button type="button" className="modal-cancel" onClick={closeModal}>Cancel</button>
                                            <button type="button" className="modal-danger" disabled={acting} onClick={handleDelete}>
                                                {acting ? 'Deleting...' : 'Delete'}
                                            </button>
                                        </div>
                                    </>
                                )}

                            </div>
                        </div>
                    )}

                    {notice && <div className="toast" role="status">{notice}</div>}

                </div>

            </div>
        </div>

    </div>

    </>
}

export default CustomerManagement;