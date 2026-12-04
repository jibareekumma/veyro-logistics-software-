


import { API_BASE, authRequest } from './auth'

const ADMIN_URL = `${API_BASE}/admin`

const getOverview = function(){
    return authRequest('/overview/', 'GET', null, ADMIN_URL)
}

const getStaff = function(){
    return authRequest('/staff/', 'GET', null, ADMIN_URL)
}

const inviteStaff = function(payload){
    return authRequest('/staff/', 'POST', payload, ADMIN_URL)
}

const updateStaff = function(id, payload){
    return authRequest(`/staff/${id}/`, 'PATCH', payload, ADMIN_URL)
}

const suspendStaff = function(id){
    return authRequest(`/staff/${id}/suspend/`, 'POST', null, ADMIN_URL)
}

const activateStaff = function(id){
    return authRequest(`/staff/${id}/activate/`, 'POST', null, ADMIN_URL)
}

const reinviteStaff = function(id){
    return authRequest(`/staff/${id}/invite/`, 'POST', null, ADMIN_URL)
}

const deleteStaff = function(id){
    return authRequest(`/staff/${id}/`, 'DELETE', null, ADMIN_URL)
}

const acceptInvite = function(payload){
    return authRequest('/accept-invite/', 'POST', payload, ADMIN_URL)
}

const getParcel = function(trackingId){
    return authRequest(`/parcels/${encodeURIComponent(trackingId)}/`, 'GET', null, ADMIN_URL)
}

const addParcelEvent = function(trackingId, payload){
    return authRequest(`/parcels/${encodeURIComponent(trackingId)}/events/`, 'POST', payload, ADMIN_URL)
}

const updateParcelEvent = function(trackingId, eventId, payload){
    return authRequest(`/parcels/${encodeURIComponent(trackingId)}/events/${eventId}/`, 'PATCH', payload, ADMIN_URL)
}

const deleteParcelEvent = function(trackingId, eventId){
    return authRequest(`/parcels/${encodeURIComponent(trackingId)}/events/${eventId}/`, 'DELETE', null, ADMIN_URL)
}

const getPricing = function(){
    return authRequest('/pricing/', 'GET', null, ADMIN_URL)
}

const updatePricing = function(payload){
    return authRequest('/pricing/', 'PATCH', payload, ADMIN_URL)
}

const getCustomers = function(params){
    const query = new URLSearchParams(params || {}).toString()
    return authRequest(`/customers/${query ? `?${query}` : ''}`, 'GET', null, ADMIN_URL)
}

const getCustomerStats = function(){
    return authRequest('/customers/stats/', 'GET', null, ADMIN_URL)
}

const getCustomer = function(id){
    return authRequest(`/customers/${id}/`, 'GET', null, ADMIN_URL)
}

const getCustomerShipments = function(id){
    return authRequest(`/customers/${id}/shipments/`, 'GET', null, ADMIN_URL)
}

const suspendCustomer = function(id){
    return authRequest(`/customers/${id}/suspend/`, 'POST', null, ADMIN_URL)
}

const activateCustomer = function(id){
    return authRequest(`/customers/${id}/activate/`, 'POST', null, ADMIN_URL)
}

const deleteCustomer = function(id){
    return authRequest(`/customers/${id}/`, 'DELETE', null, ADMIN_URL)
}

const notifyCustomer = function(id, payload){
    return authRequest(`/customers/${id}/notify/`, 'POST', payload, ADMIN_URL)
}

const getTickets = function(params){
    const query = new URLSearchParams(params || {}).toString()
    return authRequest(`/tickets/${query ? `?${query}` : ''}`, 'GET', null, ADMIN_URL)
}

const getTicketStats = function(){
    return authRequest('/tickets/stats/', 'GET', null, ADMIN_URL)
}

const getTicket = function(ticketId){
    return authRequest(`/tickets/${encodeURIComponent(ticketId)}/`, 'GET', null, ADMIN_URL)
}

const replyTicket = function(ticketId, payload){
    return authRequest(`/tickets/${encodeURIComponent(ticketId)}/reply/`, 'POST', payload, ADMIN_URL)
}

const updateTicketStatus = function(ticketId, status){
    return authRequest(`/tickets/${encodeURIComponent(ticketId)}/status/`, 'POST', { status: status }, ADMIN_URL)
}

export { getOverview, getStaff, inviteStaff, updateStaff, suspendStaff, activateStaff, reinviteStaff, deleteStaff, acceptInvite, getParcel, addParcelEvent, updateParcelEvent, deleteParcelEvent, getPricing, updatePricing, getCustomers, getCustomerStats, getCustomer, getCustomerShipments, suspendCustomer, activateCustomer, deleteCustomer, notifyCustomer, getTickets, getTicketStats, getTicket, replyTicket, updateTicketStatus }