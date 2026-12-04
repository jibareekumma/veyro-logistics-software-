

const API_BASE = `${import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'}/api`

const API_URL = `${API_BASE}/auth`

const request = async function(path, method, body, token, base = API_URL){
    const isForm = body instanceof FormData
    const headers = isForm ? {} : { 'Content-Type': 'application/json' }
    if (token) {
        headers.Authorization = `Bearer ${token}`
    }
    const response = await fetch(`${base}${path}`, {
        method: method,
        headers: headers,
        body: body ? (isForm ? body : JSON.stringify(body)) : undefined
    })
    const data = await response.json().catch(function(){
        return {}
    })
    if (!response.ok) {
        const error = new Error('Request failed')
        error.data = data
        error.status = response.status
        throw error
    }
    return data
}

const parseErrors = function(error){
    const result = {}
    if (!error.data) {
        result.general = 'Cannot reach the server. Please try again.'
        return result
    }
    Object.keys(error.data).forEach(function(key){
        const value = error.data[key]
        result[key] = Array.isArray(value) ? value[0] : String(value)
    })
    if (result.detail) {
        result.general = result.detail
    } else if (result.non_field_errors) {
        result.general = result.non_field_errors
    }
    return result
}

const getStorage = function(){
    if (localStorage.getItem('veyro_refresh')) {
        return localStorage
    }
    if (sessionStorage.getItem('veyro_refresh')) {
        return sessionStorage
    }
    return null
}

const clearSession = function(){
    ['veyro_access', 'veyro_refresh', 'veyro_user'].forEach(function(key){
        localStorage.removeItem(key)
        sessionStorage.removeItem(key)
    })
}

const saveSession = function(data, remember){
    clearSession()
    const store = remember ? localStorage : sessionStorage
    store.setItem('veyro_access', data.tokens.access)
    store.setItem('veyro_refresh', data.tokens.refresh)
    store.setItem('veyro_user', JSON.stringify(data.user))
}

const updateStoredUser = function(user){
    const storage = getStorage()
    if (storage) {
        storage.setItem('veyro_user', JSON.stringify(user))
        window.dispatchEvent(new Event('veyro-user-updated'))
    }
}

const getAccessToken = function(){
    const storage = getStorage()
    return storage ? storage.getItem('veyro_access') : null
}

const hasSession = function(){
    return getStorage() !== null
}

const getStoredUser = function(){
    const storage = getStorage()
    if (!storage) {
        return null
    }
    try {
        return JSON.parse(storage.getItem('veyro_user'))
    } catch (error) {
        return null
    }
}

const refreshAccessToken = async function(){
    const storage = getStorage()
    if (!storage) {
        return null
    }
    try {
        const data = await request('/token/refresh/', 'POST', { refresh: storage.getItem('veyro_refresh') })
        storage.setItem('veyro_access', data.access)
        if (data.refresh) {
            storage.setItem('veyro_refresh', data.refresh)
        }
        return data.access
    } catch (error) {
        if (error.status === 401) {
            clearSession()
        }
        return null
    }
}

const redirectToLogin = function(){
    if (window.location.pathname !== '/login') {
        window.location.replace('/login')
    }
}

const authRequest = async function(path, method, body, base = API_URL){
    const hadSession = hasSession()
    try {
        return await request(path, method, body, getAccessToken(), base)
    } catch (error) {
        if (error.status !== 401) {
            throw error
        }
        const newToken = await refreshAccessToken()
        if (!newToken) {
            if (hadSession && !hasSession()) {
                redirectToLogin()
            }
            throw error
        }
        try {
            return await request(path, method, body, newToken, base)
        } catch (retryError) {
            if (retryError.status === 401 && hadSession) {
                clearSession()
                redirectToLogin()
            }
            throw retryError
        }
    }
}

const registerUser = function(payload){
    return request('/register/', 'POST', payload)
}

const loginUser = function(payload){
    return request('/login/', 'POST', payload)
}

const getCurrentUser = function(){
    return authRequest('/me/', 'GET', null)
}

const updateProfile = async function(payload){
    const user = await authRequest('/me/', 'PATCH', payload)
    updateStoredUser(user)
    return user
}

const changePassword = function(payload){
    return authRequest('/password/', 'POST', payload)
}

const uploadAvatar = async function(file){
    const formData = new FormData()
    formData.append('avatar', file)
    const user = await authRequest('/avatar/', 'POST', formData)
    updateStoredUser(user)
    return user
}

const removeAvatar = async function(){
    const user = await authRequest('/avatar/', 'DELETE', null)
    updateStoredUser(user)
    return user
}

const logoutUser = function(){
    clearSession()
}

export { API_BASE, authRequest, registerUser, loginUser, getCurrentUser, updateProfile, changePassword, uploadAvatar, removeAvatar, updateStoredUser, saveSession, clearSession, getAccessToken, hasSession, getStoredUser, logoutUser, parseErrors }