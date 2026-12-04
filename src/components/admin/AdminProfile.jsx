

import { useEffect, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"

import AdminHeader from "./AdminHeader.jsx"
import { useNotifications } from "../../context/NotificationContext"
import {
    changePassword,
    getCurrentUser,
    getStoredUser,
    logoutUser,
    parseErrors,
    updateProfile,
    updateStoredUser,
    uploadAvatar,
} from "../../api/auth"
import "../../stylings/admin-stylings/AdminDashboard.scss"
import "../../stylings/admin-stylings/AdminShared.scss"
import "../../stylings/admin-stylings/AdminProfile.scss"

import pfp from "../../assets/photos/default-pfp.jpeg"
import cameraIcon from "../../assets/icons/camera.png"
import pencil from "../../assets/icons/pencil.png"
import signOut from "../../assets/icons/logout-icon.png"
import rightArr from "../../assets/icons/right-Arr.png"
import verified from "../../assets/icons/secured-icon.png"
import customerIcon from "../../assets/icons/link-admin.png"
import staffIcon from "../../assets/icons/total-admin.png"
import supportIcon from "../../assets/icons/nav-support.png"
import notificationIcon from "../../assets/icons/bell-icon.png"


const MAX_AVATAR_SIZE = 2 * 1024 * 1024

const PERMISSIONS = {
    support: [
        'View the dashboard and every customer',
        'Suspend, activate and notify customers',
        'Manage parcels and tracking events',
        'Reply to and resolve support tickets',
    ],
    operations: [
        'View the dashboard and every customer',
        'Suspend, activate and notify customers',
        'Manage parcels and tracking events',
        'Reply to and resolve support tickets',
    ],
    finance: [
        'View the dashboard and every customer',
        'Update pricing and rates',
        'View support tickets',
    ],
    super_admin: [
        'Full access to every admin page',
        'Invite, manage and remove staff',
        'Delete customers',
        'Update pricing and rates',
        'Manage parcels and support tickets',
    ],
}

const formatRole = function(role){
    if (!role) return ''
    return role.replace('_', ' ')
}

const formatDate = function(value, fallback = ''){
    if (!value) return fallback
    return new Date(value).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })
}


const AdminProfile = function(){

    const navigate = useNavigate()
    const { unreadCount } = useNotifications()
    const fileInputRef = useRef(null)

    const [profile, setProfile] = useState(getStoredUser())
    const [uploading, setUploading] = useState(false)
    const [avatarError, setAvatarError] = useState('')

    const [modal, setModal] = useState('')
    const [profileForm, setProfileForm] = useState({ full_name: '', phone: '', country: '' })
    const [passwordForm, setPasswordForm] = useState({ current_password: '', new_password: '', confirm_password: '' })
    const [actionErrors, setActionErrors] = useState({})
    const [acting, setActing] = useState(false)
    const [notice, setNotice] = useState('')

    useEffect(function(){
        let active = true
        getCurrentUser().then(function(user){
            if (active) {
                setProfile(user)
                updateStoredUser(user)
            }
        }).catch(function(){})
        return function(){ active = false }
    }, [])

    const role = profile ? profile.role : ''
    const permissions = PERMISSIONS[role] || []

    const quickLinks = [
        { id: 1, icon: customerIcon, title: 'Customers', texts: 'Manage and view all customers', to: '/admin/customers' },
        { id: 2, icon: supportIcon, title: 'Support', texts: 'Respond to customer tickets', to: '/admin/support' },
        { id: 3, icon: notificationIcon, title: 'Notifications', texts: 'Alerts for your role', to: '/admin/notifications', badge: unreadCount },
        { id: 4, icon: staffIcon, title: 'Staff', texts: 'Invite and manage staff', to: '/admin/staff', superOnly: true },
    ].filter(function(item){
        return !item.superOnly || role === 'super_admin'
    })

    const flash = function(message){
        setNotice(message)
        setTimeout(function(){ setNotice('') }, 3000)
    }

    const handleLogout = function(){
        logoutUser()
        navigate('/login', { replace: true })
    }

    const handleAvatarChange = async function(event){
        const file = event.target.files[0]
        if (!file) return
        setAvatarError('')
        if (!file.type.startsWith('image/')) {
            setAvatarError('Please choose an image file.')
            event.target.value = ''
            return
        }
        if (file.size > MAX_AVATAR_SIZE) {
            setAvatarError('Image must be 2MB or smaller.')
            event.target.value = ''
            return
        }
        setUploading(true)
        try {
            const user = await uploadAvatar(file)
            setProfile(user)
        } catch (error) {
            const errors = parseErrors(error)
            setAvatarError(errors.avatar || errors.general || 'Could not upload image. Please try again.')
        } finally {
            setUploading(false)
            if (fileInputRef.current) fileInputRef.current.value = ''
        }
    }

    const closeModal = function(){
        if (acting) return
        setModal('')
        setActionErrors({})
    }

    const openEdit = function(){
        setProfileForm({
            full_name: profile ? profile.full_name : '',
            phone: profile ? profile.phone || '' : '',
            country: profile ? profile.country || '' : '',
        })
        setActionErrors({})
        setModal('edit')
    }

    const openPassword = function(){
        setPasswordForm({ current_password: '', new_password: '', confirm_password: '' })
        setActionErrors({})
        setModal('password')
    }

    const handleProfileChange = function(e){
        setProfileForm({ ...profileForm, [e.target.name]: e.target.value })
    }

    const handlePasswordChange = function(e){
        setPasswordForm({ ...passwordForm, [e.target.name]: e.target.value })
    }

    const handleProfileSubmit = async function(e){
        e.preventDefault()
        if (acting) return
        setActionErrors({})
        setActing(true)
        try {
            const user = await updateProfile(profileForm)
            setProfile(user)
            setModal('')
            flash('Profile updated.')
        } catch (error) {
            setActionErrors(parseErrors(error))
        } finally {
            setActing(false)
        }
    }

    const handlePasswordSubmit = async function(e){
        e.preventDefault()
        if (acting) return
        setActionErrors({})
        setActing(true)
        try {
            await changePassword(passwordForm)
            setModal('')
            flash('Password updated.')
        } catch (error) {
            setActionErrors(parseErrors(error))
        } finally {
            setActing(false)
        }
    }

    return <>

    <div className="admin-dashboard">

        <div className="admin-main">

            <AdminHeader />

            <div className="admin-content">

                <div className="admin-page admin-profile-container">

                    <div className="text-container">
                        <h4>Profile</h4>
                        <p>Manage your admin account and security</p>
                        <button type="button" onClick={openEdit}>
                            <img src={pencil} alt="Edit Icon" className="edit-icon" />
                            <span className="label-short">Edit</span>
                            <span className="label-full">Edit Profile</span>
                        </button>
                    </div>

                    <section className="profile-card">

                        <div className="avatar-wrap">
                            <img
                                src={profile && profile.avatar ? profile.avatar : pfp}
                                alt="Profile"
                                style={{ opacity: uploading ? 0.5 : 1 }}
                            />
                            <input
                                type="file"
                                accept="image/*"
                                id="admin-avatar-upload"
                                ref={fileInputRef}
                                onChange={handleAvatarChange}
                                disabled={uploading}
                                hidden
                            />
                            <label htmlFor="admin-avatar-upload" className="avatar-edit">
                                <img src={cameraIcon} alt="Change profile image" />
                            </label>
                        </div>

                        <div className="profile-identity">
                            <h5>{profile ? profile.full_name : ''}</h5>
                            <p>{profile ? profile.email : ''}</p>
                            <span className="role-pill">{formatRole(role)}</span>
                            {avatarError && <p className="field-error">{avatarError}</p>}
                        </div>

                    </section>

                    <div className="profile-grid">

                        <section className="profile-panel">
                            <h3>Account Details</h3>
                            <dl className="modal-fields">
                                <div><dt>Full name</dt><dd>{profile ? profile.full_name : ''}</dd></div>
                                <div><dt>Email</dt><dd>{profile ? profile.email : ''}</dd></div>
                                <div><dt>Phone</dt><dd>{(profile && profile.phone) || '—'}</dd></div>
                                <div><dt>Country</dt><dd>{(profile && profile.country) || '—'}</dd></div>
                                <div><dt>Role</dt><dd className="capitalize">{formatRole(role)}</dd></div>
                                <div><dt>Joined</dt><dd>{formatDate(profile && profile.date_joined, '—')}</dd></div>
                                <div><dt>Last login</dt><dd>{formatDate(profile && profile.last_login, 'Never')}</dd></div>
                            </dl>
                        </section>

                        <section className="profile-panel">
                            <h3>Your Access</h3>
                            <ul className="permission-list">
                                {permissions.map(function(item){
                                    return <li key={item}>{item}</li>
                                })}
                            </ul>
                        </section>

                    </div>

                    <section className="quick-links">
                        <h3>Quick Access</h3>
                        <div className="quick-links-grid">
                            {quickLinks.map(function(item){
                                return (
                                    <div className="quick-link" key={item.id} onClick={function(){ navigate(item.to) }}>
                                        <span className="quick-link-icon">
                                            <img src={item.icon} alt="" className="small-icons" />
                                        </span>
                                        <div className="quick-link-texts">
                                            <h5>{item.title}</h5>
                                            <p>{item.texts}</p>
                                        </div>
                                        {item.badge > 0 && <span className="badge">{item.badge}</span>}
                                        <img src={rightArr} alt="" className="arrow" />
                                    </div>
                                )
                            })}
                        </div>
                    </section>

                    <section className="security-card">
                        <img src={verified} alt="Secured Icon" className="small-icons" />
                        <div className="security-texts">
                            <h5>Account security</h5>
                            <p>Use a strong password that you don't use anywhere else.</p>
                        </div>
                        <button type="button" onClick={openPassword}>Change Password</button>
                    </section>

                    <button type="button" className="logout-row" onClick={handleLogout}>
                        <img src={signOut} alt="" className="small-icons" />
                        Log Out
                    </button>

                    {modal && (
                        <div className="modal-backdrop" onClick={closeModal}>
                            <div className="modal-card" role="dialog" aria-modal="true" onClick={function(e){ e.stopPropagation() }}>

                                {modal === 'edit' && (
                                    <form onSubmit={handleProfileSubmit}>
                                        <h3>Edit Profile</h3>
                                        <div className="modal-field">
                                            <label htmlFor="edit-name">Full name</label>
                                            <input id="edit-name" name="full_name" maxLength={150} value={profileForm.full_name} onChange={handleProfileChange} />
                                            {actionErrors.full_name && <p className="field-error">{actionErrors.full_name}</p>}
                                        </div>
                                        <div className="modal-field">
                                            <label htmlFor="edit-phone">Phone</label>
                                            <input id="edit-phone" name="phone" maxLength={30} value={profileForm.phone} onChange={handleProfileChange} />
                                            {actionErrors.phone && <p className="field-error">{actionErrors.phone}</p>}
                                        </div>
                                        <div className="modal-field">
                                            <label htmlFor="edit-country">Country</label>
                                            <input id="edit-country" name="country" maxLength={100} value={profileForm.country} onChange={handleProfileChange} />
                                            {actionErrors.country && <p className="field-error">{actionErrors.country}</p>}
                                        </div>
                                        {actionErrors.general && <p className="field-error">{actionErrors.general}</p>}
                                        <div className="modal-actions">
                                            <button type="button" className="modal-cancel" onClick={closeModal}>Cancel</button>
                                            <button type="submit" className="modal-confirm" disabled={acting}>
                                                {acting ? 'Saving...' : 'Save changes'}
                                            </button>
                                        </div>
                                    </form>
                                )}

                                {modal === 'password' && (
                                    <form onSubmit={handlePasswordSubmit}>
                                        <h3>Change Password</h3>
                                        <div className="modal-field">
                                            <label htmlFor="current-password">Current password</label>
                                            <input id="current-password" type="password" name="current_password" autoComplete="current-password" value={passwordForm.current_password} onChange={handlePasswordChange} />
                                            {actionErrors.current_password && <p className="field-error">{actionErrors.current_password}</p>}
                                        </div>
                                        <div className="modal-field">
                                            <label htmlFor="new-password">New password</label>
                                            <input id="new-password" type="password" name="new_password" autoComplete="new-password" value={passwordForm.new_password} onChange={handlePasswordChange} />
                                            {actionErrors.new_password && <p className="field-error">{actionErrors.new_password}</p>}
                                        </div>
                                        <div className="modal-field">
                                            <label htmlFor="confirm-password">Confirm new password</label>
                                            <input id="confirm-password" type="password" name="confirm_password" autoComplete="new-password" value={passwordForm.confirm_password} onChange={handlePasswordChange} />
                                            {actionErrors.confirm_password && <p className="field-error">{actionErrors.confirm_password}</p>}
                                        </div>
                                        {actionErrors.general && <p className="field-error">{actionErrors.general}</p>}
                                        <div className="modal-actions">
                                            <button type="button" className="modal-cancel" onClick={closeModal}>Cancel</button>
                                            <button type="submit" className="modal-confirm" disabled={acting}>
                                                {acting ? 'Updating...' : 'Update password'}
                                            </button>
                                        </div>
                                    </form>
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

export default AdminProfile;