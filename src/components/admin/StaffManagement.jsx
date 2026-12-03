

import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"

import AdminHeader from "./AdminHeader.jsx"
import { getStoredUser, parseErrors } from "../../api/auth"
import {
    getStaff,
    inviteStaff,
    updateStaff,
    suspendStaff,
    activateStaff,
    reinviteStaff,
    deleteStaff,
} from "../../api/admin"
import "../../stylings/admin-stylings/AdminDashboard.scss"
import "../../stylings/admin-stylings/StaffManagement.scss"

import totalIcon from "../../assets/icons/total-admin.png"
import invitedIcon from "../../assets/icons/add-admin.png"
import activeIcon from "../../assets/icons/verified2.png"
import pauseIcon from "../../assets/icons/pause.png"

import searchIcon from "../../assets/icons/search-icon.png"
import dots from "../../assets/icons/3dots.png"
import suspendIcon from "../../assets/icons/other.png"
import deleteIcon from "../../assets/icons/delete.png"
import linkIcon from "../../assets/icons/link-admin.png"


const ROLES = ['support', 'operations', 'finance', 'super_admin']

const STATUS_LABELS = {
    active: 'Active',
    invited: 'Invited',
    disabled: 'Suspended',
}

const formatRole = function(role){
    if (!role) return ''
    return role.replace('_', ' ')
}

const formatDate = function(value, fallback = ''){
    if (!value) return fallback
    return new Date(value).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })
}

const Avatar = function({ member, large }){
    return (
        <span className={`avatar${large ? ' large' : ''}`}>
            {member.avatar ? <img src={member.avatar} alt={member.full_name} /> : member.initials}
        </span>
    )
}


const StaffManagement = function(){

    const navigate = useNavigate()
    const user = getStoredUser()
    const isSuperAdmin = Boolean(user && user.role === 'super_admin')

    const [staff, setStaff] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    const [search, setSearch] = useState('')
    const [roleFilter, setRoleFilter] = useState('all')
    const [statusFilter, setStatusFilter] = useState('all')

    const [modal, setModal] = useState('')
    const [selectedId, setSelectedId] = useState(null)
    const [roleDraft, setRoleDraft] = useState('support')
    const [form, setForm] = useState({ full_name: '', email: '', role: 'support' })
    const [inviteLink, setInviteLink] = useState('')
    const [copied, setCopied] = useState(false)
    const [actionErrors, setActionErrors] = useState({})
    const [acting, setActing] = useState(false)
    const [notice, setNotice] = useState('')

    const handleLoadError = function(err){
        if (err.status === 401) {
            navigate('/login')
            return true
        }
        if (err.status === 403) {
            navigate('/admin')
            return true
        }
        return false
    }

    const loadStaff = async function(){
        try {
            setStaff(await getStaff())
            setError('')
        } catch (err) {
            if (!handleLoadError(err)) {
                setError('Could not load staff. Please try again.')
            }
        } finally {
            setLoading(false)
        }
    }

    useEffect(function(){
        if (!isSuperAdmin) {
            navigate('/admin')
            return
        }
        loadStaff()
    }, [])

    const flash = function(message){
        setNotice(message)
        setTimeout(function(){ setNotice('') }, 3000)
    }

    const replaceMember = function(updated){
        setStaff(function(list){
            return list.map(function(item){
                return item.id === updated.id ? updated : item
            })
        })
    }

    const buildLink = function(token){
        return `${window.location.origin}/accept-invite/${token}`
    }

    const selected = staff.find(function(item){ return item.id === selectedId }) || null
    const isSelf = Boolean(selected && user && selected.id === user.id)

    const counts = {
        total: staff.length,
        active: staff.filter(function(item){ return item.status === 'active' }).length,
        invited: staff.filter(function(item){ return item.status === 'invited' }).length,
        disabled: staff.filter(function(item){ return item.status === 'disabled' }).length,
    }

    const staffStats = [
        { id: 1, icon: totalIcon, text: 'Total Staff', numbers: counts.total },
        { id: 2, icon: activeIcon, text: 'Active', numbers: counts.active },
        { id: 3, icon: invitedIcon, text: 'Invited', numbers: counts.invited },
        { id: 4, icon: pauseIcon, text: 'Suspended', numbers: counts.disabled },
    ]

    const visibleStaff = staff.filter(function(item){
        const term = search.trim().toLowerCase()
        const matchesSearch = !term || item.full_name.toLowerCase().includes(term) || item.email.toLowerCase().includes(term)
        const matchesRole = roleFilter === 'all' || item.role === roleFilter
        const matchesStatus = statusFilter === 'all' || item.status === statusFilter
        return matchesSearch && matchesRole && matchesStatus
    })

    const closeModal = function(){
        if (acting) return
        setModal('')
        setActionErrors({})
    }

    const openInvite = function(){
        setForm({ full_name: '', email: '', role: 'support' })
        setInviteLink('')
        setCopied(false)
        setActionErrors({})
        setModal('invite')
    }

    const openManage = function(member){
        setSelectedId(member.id)
        setRoleDraft(member.role)
        setInviteLink('')
        setCopied(false)
        setActionErrors({})
        setModal('manage')
    }

    const backToManage = function(){
        if (acting) return
        setActionErrors({})
        setModal('manage')
    }

    const handleFormChange = function(e){
        setForm({ ...form, [e.target.name]: e.target.value })
    }

    const handleInvite = async function(e){
        e.preventDefault()
        if (acting) return
        setActionErrors({})
        setInviteLink('')
        setCopied(false)
        setActing(true)
        try {
            const data = await inviteStaff(form)
            setInviteLink(buildLink(data.invite_token))
            setForm({ full_name: '', email: '', role: 'support' })
            await loadStaff()
        } catch (err) {
            setActionErrors(parseErrors(err))
        } finally {
            setActing(false)
        }
    }

    const handleCopy = async function(){
        try {
            await navigator.clipboard.writeText(inviteLink)
            setCopied(true)
            setTimeout(function(){ setCopied(false) }, 2000)
        } catch (err) {
            setCopied(false)
        }
    }

    const handleRoleSave = async function(){
        if (acting || !selected) return
        setActionErrors({})
        setActing(true)
        try {
            const updated = await updateStaff(selected.id, { role: roleDraft })
            replaceMember(updated)
            flash('Role updated.')
        } catch (err) {
            if (!handleLoadError(err)) setActionErrors(parseErrors(err))
        } finally {
            setActing(false)
        }
    }

    const runStateChange = async function(makeActive){
        if (acting || !selected) return
        setActionErrors({})
        setActing(true)
        try {
            const updated = makeActive ? await activateStaff(selected.id) : await suspendStaff(selected.id)
            replaceMember(updated)
            setModal('manage')
            flash(makeActive ? 'Account activated.' : 'Account suspended.')
        } catch (err) {
            if (!handleLoadError(err)) setActionErrors(parseErrors(err))
        } finally {
            setActing(false)
        }
    }

    const handleStateClick = function(){
        if (!selected) return
        if (selected.status === 'disabled') {
            runStateChange(true)
        } else {
            setActionErrors({})
            setModal('suspend')
        }
    }

    const handleReinvite = async function(){
        if (acting || !selected) return
        setActionErrors({})
        setCopied(false)
        setActing(true)
        try {
            const data = await reinviteStaff(selected.id)
            setInviteLink(buildLink(data.invite_token))
        } catch (err) {
            if (!handleLoadError(err)) setActionErrors(parseErrors(err))
        } finally {
            setActing(false)
        }
    }

    const openRemove = function(){
        setActionErrors({})
        setModal('remove')
    }

    const handleRemove = async function(){
        if (acting || !selected) return
        setActionErrors({})
        setActing(true)
        try {
            await deleteStaff(selected.id)
            setStaff(function(list){
                return list.filter(function(item){ return item.id !== selected.id })
            })
            setSelectedId(null)
            setModal('')
            flash('Staff member removed.')
        } catch (err) {
            if (!handleLoadError(err)) setActionErrors(parseErrors(err))
        } finally {
            setActing(false)
        }
    }

    return <>

    <div className="admin-dashboard">

        <div className="admin-main">

            <AdminHeader />

            <div className="admin-content">

                <div className="staff-management-container">

                    <div className="text-container">
                        <h4>Staff</h4>
                        <p>Invite, manage and remove staff members</p>
                        <button type="button" onClick={openInvite}>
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
                                <path d="M12 5v14M5 12h14" />
                            </svg>
                            <span className="label-short">Invite</span>
                            <span className="label-full">Invite Staff</span>
                        </button>
                    </div>

                    <div className="staff-stats-container">
                        {staffStats.map(function(item){
                            return (
                                <div className="staff-stat-item" key={item.id}>
                                    <span className="stat-icon-wrap">
                                        <img src={item.icon} alt="Stat Item" loading="lazy" className="stats-icon" />
                                    </span>
                                    <p>{item.text}</p>
                                    <h5>{item.numbers}</h5>
                                </div>
                            )
                        })}
                    </div>

                    <div className="staff-search-container">
                        <div className="search-field">
                            <img src={searchIcon} alt="Search Icon" className="small-icons" />
                            <input
                                type="search"
                                placeholder="Search staff..."
                                value={search}
                                onChange={function(e){ setSearch(e.target.value) }}
                            />
                        </div>

                        <select className="filter-select" value={roleFilter} onChange={function(e){ setRoleFilter(e.target.value) }}>
                            <option value="all">All Roles</option>
                            {ROLES.map(function(role){
                                return <option key={role} value={role}>{formatRole(role)}</option>
                            })}
                        </select>

                        <select className="filter-select" value={statusFilter} onChange={function(e){ setStatusFilter(e.target.value) }}>
                            <option value="all">All Statuses</option>
                            <option value="active">Active</option>
                            <option value="invited">Invited</option>
                            <option value="disabled">Suspended</option>
                        </select>
                    </div>

                    {loading && <p className="list-message">Loading staff...</p>}

                    {error && <p className="list-message">{error}</p>}

                    {!loading && !error && visibleStaff.length === 0 && (
                        <p className="list-message">No staff members found.</p>
                    )}

                    <ul className="staff-list">
                        {visibleStaff.map(function(item){
                            return (
                                <li
                                    key={item.id}
                                    className="staff-list-item"
                                    onClick={function(){ openManage(item) }}
                                >
                                    <Avatar member={item} />
                                    <div className="staff-list-info">
                                        <strong>{item.full_name}{user && item.id === user.id ? ' (You)' : ''}</strong>
                                        <small>{item.email}</small>
                                        <span className="role-pill">{formatRole(item.role)}</span>
                                    </div>
                                    <span className={`status-pill ${item.status}`}>{STATUS_LABELS[item.status]}</span>
                                    <img src={dots} alt="Manage staff" className="small-icons" />
                                </li>
                            )
                        })}
                    </ul>

                    <div className="staff-table-wrap">
                        <table className="staff-table">
                            <thead>
                                <tr>
                                    <th>Staff</th>
                                    <th>Email</th>
                                    <th>Role</th>
                                    <th>Status</th>
                                    <th>Last Login</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {visibleStaff.map(function(item){
                                    return (
                                        <tr key={item.id} onClick={function(){ openManage(item) }}>
                                            <td>
                                                <div className="staff-cell">
                                                    <Avatar member={item} />
                                                    <span>{item.full_name}{user && item.id === user.id ? ' (You)' : ''}</span>
                                                </div>
                                            </td>
                                            <td>{item.email}</td>
                                            <td><span className="role-pill">{formatRole(item.role)}</span></td>
                                            <td>
                                                <span className={`status-pill ${item.status}`}>{STATUS_LABELS[item.status]}</span>
                                            </td>
                                            <td>{formatDate(item.last_login, 'Never')}</td>
                                            <td>
                                                <img src={dots} alt="Manage staff" className="small-icons" />
                                            </td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    </div>

                    {modal && (
                        <div className="modal-backdrop" onClick={closeModal}>
                            <div className="modal-card" role="dialog" aria-modal="true" onClick={function(e){ e.stopPropagation() }}>

                                {modal === 'invite' && (
                                    <form onSubmit={handleInvite}>
                                        <h3>Invite Staff</h3>
                                        <p>Create an invite link and send it to the new staff member.</p>
                                        <div className="modal-field">
                                            <label htmlFor="invite-name">Full name</label>
                                            <input id="invite-name" name="full_name" placeholder="e.g. John Doe" value={form.full_name} onChange={handleFormChange} />
                                            {actionErrors.full_name && <p className="field-error">{actionErrors.full_name}</p>}
                                        </div>
                                        <div className="modal-field">
                                            <label htmlFor="invite-email">Email</label>
                                            <input id="invite-email" name="email" placeholder="e.g. john@veyro.com" value={form.email} onChange={handleFormChange} />
                                            {actionErrors.email && <p className="field-error">{actionErrors.email}</p>}
                                        </div>
                                        <div className="modal-field">
                                            <label htmlFor="invite-role">Role</label>
                                            <select id="invite-role" name="role" value={form.role} onChange={handleFormChange}>
                                                {ROLES.map(function(role){
                                                    return <option key={role} value={role}>{formatRole(role)}</option>
                                                })}
                                            </select>
                                            {actionErrors.role && <p className="field-error">{actionErrors.role}</p>}
                                        </div>
                                        {actionErrors.general && <p className="field-error">{actionErrors.general}</p>}

                                        {inviteLink && (
                                            <div className="invite-link">
                                                <img src={linkIcon} alt="Link Icon" className="small-icons" />
                                                <div className="invite-link-body">
                                                    <p>Send this link to the new staff member. It works once and expires in 7 days.</p>
                                                    <input readOnly value={inviteLink} onFocus={function(e){ e.target.select() }} />
                                                </div>
                                                <button className="copy-button" type="button" onClick={handleCopy}>
                                                    {copied ? 'Copied' : 'Copy'}
                                                </button>
                                            </div>
                                        )}

                                        <div className="modal-actions">
                                            <button type="button" className="modal-cancel" onClick={closeModal}>Close</button>
                                            <button type="submit" className="modal-confirm" disabled={acting}>
                                                {acting ? 'Creating invite...' : 'Create invite link'}
                                            </button>
                                        </div>
                                    </form>
                                )}

                                {modal === 'manage' && selected && (
                                    <>
                                        <h3>Manage Staff</h3>
                                        <div className="member-head">
                                            <Avatar member={selected} large />
                                            <div>
                                                <strong>{selected.full_name}</strong>
                                                <small>{selected.email}</small>
                                                <span className={`status-pill ${selected.status}`}>{STATUS_LABELS[selected.status]}</span>
                                            </div>
                                        </div>

                                        <dl className="member-fields">
                                            <div><dt>Role</dt><dd>{formatRole(selected.role)}</dd></div>
                                            <div><dt>Joined</dt><dd>{formatDate(selected.date_joined)}</dd></div>
                                            <div><dt>Last login</dt><dd>{formatDate(selected.last_login, 'Never')}</dd></div>
                                        </dl>

                                        {isSelf && <p>This is your own account, so it can't be changed here.</p>}

                                        <div className="modal-field">
                                            <label htmlFor="role-draft">Change role</label>
                                            <select
                                                id="role-draft"
                                                value={roleDraft}
                                                disabled={isSelf || acting}
                                                onChange={function(e){ setRoleDraft(e.target.value) }}
                                            >
                                                {ROLES.map(function(role){
                                                    return <option key={role} value={role}>{formatRole(role)}</option>
                                                })}
                                            </select>
                                        </div>

                                        {actionErrors.general && <p className="field-error">{actionErrors.general}</p>}
                                        {actionErrors.role && <p className="field-error">{actionErrors.role}</p>}

                                        {inviteLink && (
                                            <div className="invite-link">
                                                <img src={linkIcon} alt="Link Icon" className="small-icons" />
                                                <div className="invite-link-body">
                                                    <p>Send this link to the staff member. It works once and expires in 7 days.</p>
                                                    <input readOnly value={inviteLink} onFocus={function(e){ e.target.select() }} />
                                                </div>
                                                <button className="copy-button" type="button" onClick={handleCopy}>
                                                    {copied ? 'Copied' : 'Copy'}
                                                </button>
                                            </div>
                                        )}

                                        <div className="member-actions">
                                            <button
                                                type="button"
                                                className="member-action"
                                                disabled={isSelf || acting}
                                                onClick={handleStateClick}
                                            >
                                                <img src={suspendIcon} alt="Suspend Icon" className="small-icons" />
                                                {selected.status === 'disabled' ? 'Activate Account' : 'Suspend Account'}
                                            </button>
                                            {selected.status === 'invited' && (
                                                <button
                                                    type="button"
                                                    className="member-action"
                                                    disabled={acting}
                                                    onClick={handleReinvite}
                                                >
                                                    <img src={linkIcon} alt="Link Icon" className="small-icons" />
                                                    Resend Invite Link
                                                </button>
                                            )}
                                            <button
                                                type="button"
                                                className="member-action danger"
                                                disabled={isSelf || acting}
                                                onClick={openRemove}
                                            >
                                                <img src={deleteIcon} alt="Delete Icon" className="small-icons" id="delete-icon" />
                                                Remove Staff
                                            </button>
                                        </div>

                                        <div className="modal-actions">
                                            <button type="button" className="modal-cancel" onClick={closeModal}>Close</button>
                                            <button
                                                type="button"
                                                className="modal-confirm"
                                                disabled={isSelf || acting || roleDraft === selected.role}
                                                onClick={handleRoleSave}
                                            >
                                                {acting ? 'Saving...' : 'Save role'}
                                            </button>
                                        </div>
                                    </>
                                )}

                                {modal === 'suspend' && selected && (
                                    <>
                                        <h3>Suspend account?</h3>
                                        <p>{selected.full_name} will be signed out and unable to log in until you activate the account again.</p>
                                        {actionErrors.general && <p className="field-error">{actionErrors.general}</p>}
                                        <div className="modal-actions">
                                            <button type="button" className="modal-cancel" onClick={backToManage}>Cancel</button>
                                            <button type="button" className="modal-confirm" disabled={acting} onClick={function(){ runStateChange(false) }}>
                                                {acting ? 'Suspending...' : 'Suspend'}
                                            </button>
                                        </div>
                                    </>
                                )}

                                {modal === 'remove' && selected && (
                                    <>
                                        <h3>Remove staff member?</h3>
                                        <p>
                                            {selected.status === 'invited'
                                                ? `${selected.full_name} has not accepted the invite yet, so the account will be deleted completely.`
                                                : `${selected.full_name} will be removed from the staff list and can no longer sign in.`}
                                        </p>
                                        {actionErrors.general && <p className="field-error">{actionErrors.general}</p>}
                                        <div className="modal-actions">
                                            <button type="button" className="modal-cancel" onClick={backToManage}>Cancel</button>
                                            <button type="button" className="modal-danger" disabled={acting} onClick={handleRemove}>
                                                {acting ? 'Removing...' : 'Remove'}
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

export default StaffManagement;