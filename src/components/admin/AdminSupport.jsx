

import { useEffect, useState } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"

import AdminHeader from "./AdminHeader.jsx"
import { getStoredUser, parseErrors } from "../../api/auth"
import {
    getTickets,
    getTicketStats,
    getTicket,
    replyTicket,
    updateTicketStatus,
} from "../../api/admin"
import "../../stylings/admin-stylings/AdminDashboard.scss"
import "../../stylings/admin-stylings/AdminShared.scss"
import "../../stylings/admin-stylings/AdminSupport.scss"

import totalIcon from "../../assets/icons/nav-support.png"
import openIcon from "../../assets/icons/opened.png"
import progressIcon from "../../assets/icons/spinner.png"
import resolvedIcon from "../../assets/icons/completed.png"

import searchIcon from "../../assets/icons/search-icon.png"
import dots from "../../assets/icons/3dots.png"
import forwardIcon from "../../assets/icons/forward.png"
import previousIcon from "../../assets/icons/previous.png"


const MANAGE_ROLES = ['support', 'operations', 'super_admin']

const STATUS_OPTIONS = [
    { value: 'open', label: 'Open' },
    { value: 'in_progress', label: 'In Progress' },
    { value: 'resolved', label: 'Resolved' },
    { value: 'closed', label: 'Closed' },
]

const CATEGORY_OPTIONS = [
    { value: 'shipments', label: 'Shipments' },
    { value: 'account', label: 'Account' },
    { value: 'tracking', label: 'Tracking' },
    { value: 'billing', label: 'Billing' },
    { value: 'general', label: 'General' },
]

const STATUS_ACTIONS = {
    open: [
        { status: 'in_progress', label: 'Mark in progress' },
        { status: 'resolved', label: 'Mark resolved' },
        { status: 'closed', label: 'Close ticket' },
    ],
    in_progress: [
        { status: 'resolved', label: 'Mark resolved' },
        { status: 'closed', label: 'Close ticket' },
    ],
    resolved: [
        { status: 'in_progress', label: 'Reopen ticket' },
        { status: 'closed', label: 'Close ticket' },
    ],
    closed: [
        { status: 'in_progress', label: 'Reopen ticket' },
    ],
}

const formatDate = function(value, fallback = ''){
    if (!value) return fallback
    return new Date(value).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })
}

const formatDateTime = function(value){
    if (!value) return ''
    return new Date(value).toLocaleString('en-US', { month: 'short', day: '2-digit', hour: 'numeric', minute: '2-digit' })
}

const formatCount = function(value){
    if (value === null || value === undefined) return '—'
    return Number(value).toLocaleString()
}

const needsReply = function(ticket){
    return (ticket.status === 'open' || ticket.status === 'in_progress') && !ticket.has_response
}


const AdminSupport = function(){

    const navigate = useNavigate()
    const [searchParams, setSearchParams] = useSearchParams()
    const user = getStoredUser()
    const canManage = Boolean(user && MANAGE_ROLES.includes(user.role))

    const [stats, setStats] = useState(null)
    const [tickets, setTickets] = useState([])
    const [count, setCount] = useState(0)
    const [numPages, setNumPages] = useState(1)
    const [pageSize, setPageSize] = useState(10)
    const [listLoading, setListLoading] = useState(true)
    const [listError, setListError] = useState('')
    const [reloadKey, setReloadKey] = useState(0)

    const [search, setSearch] = useState('')
    const [debouncedSearch, setDebouncedSearch] = useState('')
    const [statusFilter, setStatusFilter] = useState('all')
    const [categoryFilter, setCategoryFilter] = useState('all')
    const [page, setPage] = useState(1)

    const [openTicketId, setOpenTicketId] = useState('')
    const [detail, setDetail] = useState(null)
    const [detailLoading, setDetailLoading] = useState(false)
    const [detailError, setDetailError] = useState('')
    const [reply, setReply] = useState('')
    const [actionErrors, setActionErrors] = useState({})
    const [acting, setActing] = useState(false)
    const [notice, setNotice] = useState('')

    const handleLoadError = function(error){
        if (error.status === 401) {
            navigate('/login')
            return true
        }
        if (error.status === 403) {
            navigate('/admin')
            return true
        }
        return false
    }

    const loadStats = async function(){
        try {
            setStats(await getTicketStats())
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
            if (statusFilter !== 'all') params.status = statusFilter
            if (categoryFilter !== 'all') params.category = categoryFilter
            try {
                const data = await getTickets(params)
                if (!active) return
                setTickets(data.results)
                setCount(data.count)
                setNumPages(data.num_pages)
                setPageSize(data.page_size)
                if (data.page !== page) setPage(data.page)
            } catch (error) {
                if (active && !handleLoadError(error)) {
                    setListError('Could not load tickets. Please try again.')
                }
            } finally {
                if (active) setListLoading(false)
            }
        }
        load()
        return function(){ active = false }
    }, [page, debouncedSearch, statusFilter, categoryFilter, reloadKey])

    useEffect(function(){
        const target = searchParams.get('ticket')
        if (target) {
            setDetail(null)
            setReply('')
            setActionErrors({})
            setOpenTicketId(target.toUpperCase())
        }
    }, [searchParams])

    useEffect(function(){
        if (!openTicketId) {
            setDetail(null)
            return
        }
        let active = true
        const load = async function(){
            setDetailLoading(true)
            setDetailError('')
            try {
                const data = await getTicket(openTicketId)
                if (active) setDetail(data)
            } catch (error) {
                if (active && !handleLoadError(error)) {
                    setDetailError('Could not load this ticket.')
                }
            } finally {
                if (active) setDetailLoading(false)
            }
        }
        load()
        return function(){ active = false }
    }, [openTicketId])

    const flash = function(message){
        setNotice(message)
        setTimeout(function(){ setNotice('') }, 3000)
    }

    const handleSearch = function(e){
        setSearch(e.target.value)
    }

    const handleStatusFilter = function(e){
        setStatusFilter(e.target.value)
        setPage(1)
    }

    const handleCategoryFilter = function(e){
        setCategoryFilter(e.target.value)
        setPage(1)
    }

    const handlePage = function(number){
        setPage(Math.min(numPages, Math.max(1, number)))
    }

    const openTicket = function(ticketId){
        setDetail(null)
        setReply('')
        setActionErrors({})
        setOpenTicketId(ticketId)
    }

    const closeModal = function(){
        if (acting) return
        if (searchParams.get('ticket')) setSearchParams({}, { replace: true })
        setOpenTicketId('')
        setActionErrors({})
        setReply('')
    }

    const handleReply = async function(e){
        e.preventDefault()
        if (acting || !detail) return
        setActionErrors({})
        setActing(true)
        try {
            const updated = await replyTicket(detail.ticket_id, { message: reply })
            setDetail(updated)
            setReply('')
            setReloadKey(function(key){ return key + 1 })
            flash('Reply sent.')
        } catch (error) {
            if (!handleLoadError(error)) setActionErrors(parseErrors(error))
        } finally {
            setActing(false)
        }
    }

    const handleStatus = async function(nextStatus){
        if (acting || !detail) return
        setActionErrors({})
        setActing(true)
        try {
            const updated = await updateTicketStatus(detail.ticket_id, nextStatus)
            setDetail(updated)
            setReloadKey(function(key){ return key + 1 })
            flash('Ticket updated.')
        } catch (error) {
            if (!handleLoadError(error)) setActionErrors(parseErrors(error))
        } finally {
            setActing(false)
        }
    }

    const openParcel = function(trackingId){
        navigate(`/parcel-dashboard/${trackingId}`)
    }

    const ticketStats = [
        { id: 1, icon: totalIcon, text: 'Total Tickets', numbers: formatCount(stats && stats.total) },
        { id: 2, icon: openIcon, text: 'Open', numbers: formatCount(stats && stats.open) },
        { id: 3, icon: progressIcon, text: 'In Progress', numbers: formatCount(stats && stats.in_progress) },
        { id: 4, icon: resolvedIcon, text: 'Resolved', numbers: formatCount(stats && stats.resolved) },
    ]

    const firstPage = Math.max(1, Math.min(page - 1, numPages - 2))
    const lastPage = Math.min(numPages, firstPage + 2)
    const pageNumbers = []
    for (let number = firstPage; number <= lastPage; number++) {
        pageNumbers.push(number)
    }

    const rangeStart = count ? (page - 1) * pageSize + 1 : 0
    const rangeEnd = rangeStart ? rangeStart + tickets.length - 1 : 0

    return <>

    <div className="admin-dashboard">

        <div className="admin-main">

            <AdminHeader />

            <div className="admin-content">

                <div className="admin-page support-management-container">

                    <div className="text-container">
                        <h4>Support</h4>
                        <p>Review and respond to customer support tickets</p>
                    </div>

                    <div className="stats-container">
                        {ticketStats.map(function(item){
                            return (
                                <div className="stat-item" key={item.id}>
                                    <span className="stat-icon-wrap">
                                        <img src={item.icon} alt="Stat Item" loading="lazy" className="stats-icon" />
                                    </span>
                                    <p>{item.text}</p>
                                    <h5>{item.numbers}</h5>
                                </div>
                            )
                        })}
                    </div>

                    <div className="search-container">
                        <div className="search-field">
                            <img src={searchIcon} alt="Search Icon" className="small-icons" />
                            <input
                                type="search"
                                placeholder="Search by ticket, subject, customer..."
                                value={search}
                                onChange={handleSearch}
                            />
                        </div>

                        <select className="filter-select" value={statusFilter} onChange={handleStatusFilter}>
                            <option value="all">All Statuses</option>
                            {STATUS_OPTIONS.map(function(option){
                                return <option key={option.value} value={option.value}>{option.label}</option>
                            })}
                        </select>

                        <select className="filter-select" value={categoryFilter} onChange={handleCategoryFilter}>
                            <option value="all">All Categories</option>
                            {CATEGORY_OPTIONS.map(function(option){
                                return <option key={option.value} value={option.value}>{option.label}</option>
                            })}
                        </select>
                    </div>

                    {listLoading && tickets.length === 0 && (
                        <p className="list-message">Loading tickets...</p>
                    )}

                    {listError && <p className="list-message">{listError}</p>}

                    {!listLoading && !listError && tickets.length === 0 && (
                        <p className="list-message">No tickets found.</p>
                    )}

                    <ul className="admin-list">
                        {tickets.map(function(item){
                            return (
                                <li
                                    key={item.id}
                                    className="admin-list-item"
                                    onClick={function(){ openTicket(item.ticket_id) }}
                                >
                                    <div className="admin-list-info">
                                        <strong>#{item.ticket_id} · {item.subject}</strong>
                                        <small>{item.customer_name} · {item.category_label}</small>
                                        {needsReply(item) && <span className="needs-reply">Needs reply</span>}
                                    </div>
                                    <span className={`status-pill ${item.status}`}>{item.status_label}</span>
                                    <img src={dots} alt="Open ticket" className="small-icons" />
                                </li>
                            )
                        })}
                    </ul>

                    <div className="table-wrap">
                        <table className="admin-table">
                            <thead>
                                <tr>
                                    <th>Ticket</th>
                                    <th>Customer</th>
                                    <th>Subject</th>
                                    <th>Category</th>
                                    <th>Status</th>
                                    <th>Last Updated</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {tickets.map(function(item){
                                    return (
                                        <tr key={item.id} onClick={function(){ openTicket(item.ticket_id) }}>
                                            <td>
                                                #{item.ticket_id}
                                                {needsReply(item) && <span className="needs-reply">Needs reply</span>}
                                            </td>
                                            <td>
                                                <div className="ticket-customer">
                                                    <span>{item.customer_name}</span>
                                                    <small>{item.customer_email}</small>
                                                </div>
                                            </td>
                                            <td className="subject-cell">{item.subject}</td>
                                            <td>{item.category_label}</td>
                                            <td>
                                                <span className={`status-pill ${item.status}`}>{item.status_label}</span>
                                            </td>
                                            <td>{formatDate(item.updated_at)}</td>
                                            <td>
                                                <img src={dots} alt="Open ticket" className="small-icons" />
                                            </td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    </div>

                    <div className="admin-pagination">
                        <p>
                            {count
                                ? `Showing ${rangeStart}-${rangeEnd} of ${count.toLocaleString()} tickets`
                                : 'Showing 0 tickets'}
                        </p>
                        <div className="pager">
                            <button type="button" className="pager-button" disabled={page <= 1} onClick={function(){ handlePage(page - 1) }}>
                                <img src={previousIcon} alt="Previous page" className="small-icons" />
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
                                <img src={forwardIcon} alt="Next page" className="small-icons" />
                            </button>
                        </div>
                    </div>

                    {openTicketId && (
                        <div className="modal-backdrop" onClick={closeModal}>
                            <div className="modal-card" role="dialog" aria-modal="true" onClick={function(e){ e.stopPropagation() }}>

                                {detailLoading && !detail && <p>Loading ticket...</p>}

                                {detailError && <p className="field-error">{detailError}</p>}

                                {detail && (
                                    <>
                                        <div className="ticket-head">
                                            <h3>#{detail.ticket_id}</h3>
                                            <span className={`status-pill ${detail.status}`}>{detail.status_label}</span>
                                        </div>

                                        <strong className="ticket-subject">{detail.subject}</strong>

                                        <dl className="modal-fields">
                                            <div><dt>Customer</dt><dd>{detail.customer.full_name}</dd></div>
                                            <div><dt>Email</dt><dd>{detail.customer.email}</dd></div>
                                            <div><dt>Phone</dt><dd>{detail.customer.phone || '—'}</dd></div>
                                            <div><dt>Category</dt><dd>{detail.category_label}</dd></div>
                                            <div>
                                                <dt>Tracking ID</dt>
                                                <dd>
                                                    {detail.tracking_id ? (
                                                        <button
                                                            type="button"
                                                            className="tracking-link"
                                                            onClick={function(){ openParcel(detail.tracking_id) }}
                                                        >
                                                            {detail.tracking_id}
                                                        </button>
                                                    ) : 'None'}
                                                </dd>
                                            </div>
                                            <div><dt>Created</dt><dd>{formatDateTime(detail.created_at)}</dd></div>
                                        </dl>

                                        <div className="ticket-description">
                                            <span>Customer's description</span>
                                            <p>{detail.description}</p>
                                        </div>

                                        <div className="thread">
                                            {detail.replies.length === 0 && (
                                                <p className="thread-empty">No replies yet.</p>
                                            )}
                                            {detail.replies.map(function(item){
                                                return (
                                                    <div className={`message ${item.is_staff_reply ? 'staff' : 'customer'}`} key={item.id}>
                                                        <div className="message-head">
                                                            <strong>{item.author_name}</strong>
                                                            <small>{formatDateTime(item.created_at)}</small>
                                                        </div>
                                                        <p>{item.message}</p>
                                                    </div>
                                                )
                                            })}
                                        </div>

                                        {detail.status !== 'closed' && (
                                            <form onSubmit={handleReply}>
                                                <div className="modal-field">
                                                    <label htmlFor="ticket-reply">Reply to customer</label>
                                                    <textarea
                                                        id="ticket-reply"
                                                        rows={4}
                                                        maxLength={2000}
                                                        disabled={!canManage || acting}
                                                        value={reply}
                                                        onChange={function(e){ setReply(e.target.value) }}
                                                    />
                                                    {actionErrors.message && <p className="field-error">{actionErrors.message}</p>}
                                                </div>
                                                {actionErrors.general && <p className="field-error">{actionErrors.general}</p>}
                                                <div className="modal-actions">
                                                    <button type="submit" className="modal-confirm" disabled={!canManage || acting || !reply.trim()}>
                                                        {acting ? 'Sending...' : 'Send reply'}
                                                    </button>
                                                </div>
                                            </form>
                                        )}

                                        {detail.status === 'closed' && (
                                            <p>This ticket is closed. Reopen it to reply.</p>
                                        )}

                                        {!canManage && <p>Your role can view tickets but not respond to them.</p>}

                                        {canManage && (
                                            <div className="status-actions">
                                                {STATUS_ACTIONS[detail.status].map(function(action){
                                                    return (
                                                        <button
                                                            key={action.status}
                                                            type="button"
                                                            disabled={acting}
                                                            onClick={function(){ handleStatus(action.status) }}
                                                        >
                                                            {action.label}
                                                        </button>
                                                    )
                                                })}
                                            </div>
                                        )}
                                    </>
                                )}

                                <div className="modal-actions">
                                    <button type="button" className="modal-cancel" onClick={closeModal}>Close</button>
                                </div>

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

export default AdminSupport;