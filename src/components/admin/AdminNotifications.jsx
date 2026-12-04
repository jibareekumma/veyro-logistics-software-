

import { useState } from "react"
import { useNavigate } from "react-router-dom"

import AdminHeader from "./AdminHeader.jsx"
import { useNotifications } from "../../context/NotificationContext"
import "../../stylings/admin-stylings/AdminDashboard.scss"
import "../../stylings/admin-stylings/AdminShared.scss"
import "../../stylings/admin-stylings/AdminNotifications.scss"


const KIND_LABELS = {
    shipment_created: 'Shipment',
    shipment_update: 'Shipment update',
    admin_alert: 'Admin',
    payment: 'Payment',
    system: 'System',
    ticket: 'Support',
    account: 'Customers',
    staff: 'Staff',
}

const timeAgo = function(value){
    const seconds = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000))
    if (seconds < 60) return 'Just now'
    const minutes = Math.floor(seconds / 60)
    if (minutes < 60) return `${minutes}m ago`
    const hours = Math.floor(minutes / 60)
    if (hours < 24) return `${hours}h ago`
    const days = Math.floor(hours / 24)
    if (days < 7) return `${days}d ago`
    return new Date(value).toLocaleDateString()
}

const getTarget = function(item){
    if (item.ticket_id) return `/admin/support?ticket=${item.ticket_id}`
    if (item.tracking_id) return `/parcel-dashboard/${item.tracking_id}`
    if (item.kind === 'account') return '/admin/customers'
    if (item.kind === 'staff') return '/admin/staff'
    return ''
}


const AdminNotifications = function(){

    const navigate = useNavigate()
    const { items, unreadCount, isLoaded, markRead, markAllRead } = useNotifications()

    const [filter, setFilter] = useState('all')

    const visibleItems = filter === 'unread'
        ? items.filter(function(item){ return !item.is_read })
        : items

    const handleOpen = function(item){
        markRead(item.id)
        const target = getTarget(item)
        if (target) navigate(target)
    }

    return <>

    <div className="admin-dashboard">

        <div className="admin-main">

            <AdminHeader />

            <div className="admin-content">

                <div className="admin-page admin-notifications-container">

                    <div className="text-container">
                        <h4>Notifications</h4>
                        <p>
                            {unreadCount > 0
                                ? `You have ${unreadCount} unread ${unreadCount === 1 ? 'notification' : 'notifications'}.`
                                : "You're all caught up."}
                        </p>
                        <button type="button" onClick={markAllRead} disabled={unreadCount === 0}>
                            <span className="label-short">Mark all</span>
                            <span className="label-full">Mark all as read</span>
                        </button>
                    </div>

                    <div className="notification-tabs">
                        <button
                            type="button"
                            className={filter === 'all' ? 'tab active' : 'tab'}
                            onClick={function(){ setFilter('all') }}
                        >
                            All
                        </button>
                        <button
                            type="button"
                            className={filter === 'unread' ? 'tab active' : 'tab'}
                            onClick={function(){ setFilter('unread') }}
                        >
                            Unread
                        </button>
                    </div>

                    {!isLoaded && <p className="list-message">Loading notifications...</p>}

                    {isLoaded && visibleItems.length === 0 && (
                        <p className="list-message">
                            {filter === 'unread' ? 'No unread notifications.' : 'You have no notifications yet.'}
                        </p>
                    )}

                    <div className="notification-list">
                        {visibleItems.map(function(item){
                            return (
                                <button
                                    type="button"
                                    key={item.id}
                                    className={item.is_read ? 'notification-item' : 'notification-item unread'}
                                    onClick={function(){ handleOpen(item) }}
                                >
                                    <span className="item-marker"></span>
                                    <div className="item-body">
                                        <h5>{item.title}</h5>
                                        <p>{item.message}</p>
                                        <span className="item-tag">
                                            {item.ticket_id || item.tracking_id || KIND_LABELS[item.kind] || 'System'}
                                        </span>
                                    </div>
                                    <span className="item-time">{timeAgo(item.created_at)}</span>
                                </button>
                            )
                        })}
                    </div>

                </div>

            </div>
        </div>

    </div>

    </>
}

export default AdminNotifications;