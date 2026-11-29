

import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { getPricing, updatePricing } from '../../api/admin'
import { getStoredUser, parseErrors } from '../../api/auth'
import { formatDateTime } from '../../api/shipmentDisplays.js'

import AdminHeader from './AdminHeader.jsx'

import '../../stylings/admin-stylings/AdminDashboard.scss'
import '../../stylings/admin-stylings/AdminPricing.scss'

const PRICING_ROLES = ['finance', 'super_admin']

const DELIVERY_ROWS = [
    { key: 'standard', label: 'Standard Delivery', days: '5 - 10 days' },
    { key: 'express', label: 'Express Delivery', days: '2 - 4 days' },
    { key: 'priority', label: 'Priority Delivery', days: '1 - 2 days' }
]

const MODE_FIELDS = [
    { name: 'mode_ocean', label: 'Ocean freight' },
    { name: 'mode_road', label: 'Road freight' },
    { name: 'mode_air', label: 'Air freight' }
]

const METHOD_FIELDS = [
    { name: 'method_fcl', label: 'FCL (Full Container Load)' },
    { name: 'method_lcl', label: 'LCL (Less than Container Load)' }
]

const MONEY_FIELDS = [
    'price_standard', 'price_express', 'price_priority',
    'per_kg_standard', 'per_kg_express', 'per_kg_priority',
    'insurance_cents'
]

const PERCENT_FIELDS = [
    'mode_ocean', 'mode_road', 'mode_air',
    'method_fcl', 'method_lcl',
    'fuel_percent'
]

const toForm = function(data){
    const values = {}
    MONEY_FIELDS.forEach(function(name){
        values[name] = (data[name] / 100).toFixed(2)
    })
    PERCENT_FIELDS.forEach(function(name){
        values[name] = String(data[name])
    })
    values.included_kg = String(Number(data.included_kg))
    return values
}

const buildPayload = function(values){
    const payload = {}
    MONEY_FIELDS.forEach(function(name){
        payload[name] = Math.round(Number(values[name]) * 100)
    })
    PERCENT_FIELDS.forEach(function(name){
        payload[name] = Number(values[name])
    })
    payload.included_kg = String(values.included_kg).trim()
    return payload
}

const validateValues = function(values){
    const errors = {}
    MONEY_FIELDS.forEach(function(name){
        const value = values[name]
        if (value === '' || isNaN(Number(value)) || Number(value) < 0) {
            errors[name] = 'Enter a valid amount'
        }
    })
    PERCENT_FIELDS.forEach(function(name){
        const value = values[name]
        if (value === '' || !Number.isInteger(Number(value)) || Number(value) < 0) {
            errors[name] = 'Enter a whole number'
        }
    })
    const kg = values.included_kg
    if (kg === '' || isNaN(Number(kg)) || Number(kg) < 0) {
        errors.included_kg = 'Enter a valid weight'
    }
    return errors
}

const AdminPricing = function(){

    const navigate = useNavigate()
    const user = getStoredUser()
    const canEdit = Boolean(user && PRICING_ROLES.includes(user.role))

    const [values, setValues] = useState(null)
    const [meta, setMeta] = useState({ updated_at: '', updated_by_name: '' })
    const [loading, setLoading] = useState(true)
    const [loadFailed, setLoadFailed] = useState(false)
    const [errors, setErrors] = useState({})
    const [saving, setSaving] = useState(false)
    const [saved, setSaved] = useState(false)

    useEffect(function(){
        let active = true

        getPricing()
            .then(function(data){
                if (active) {
                    setValues(toForm(data))
                    setMeta({ updated_at: data.updated_at, updated_by_name: data.updated_by_name })
                }
            })
            .catch(function(error){
                if (!active) {
                    return
                }
                if (error.status === 401) {
                    navigate('/login')
                } else if (error.status === 403) {
                    navigate('/dashboard')
                } else {
                    setLoadFailed(true)
                }
            })
            .finally(function(){
                if (active) {
                    setLoading(false)
                }
            })

        return function(){
            active = false
        }
    }, [])

    const handleChange = function(e){
        setValues({ ...values, [e.target.name]: e.target.value })
        setSaved(false)
    }

    const handleSubmit = async function(e){
        e.preventDefault()
        if (saving || !canEdit) return

        const clientErrors = validateValues(values)
        if (Object.keys(clientErrors).length > 0) {
            setErrors(clientErrors)
            setSaved(false)
            return
        }

        setSaving(true)
        setErrors({})
        setSaved(false)

        try {
            const updated = await updatePricing(buildPayload(values))
            setValues(toForm(updated))
            setMeta({ updated_at: updated.updated_at, updated_by_name: updated.updated_by_name })
            setSaved(true)
        } catch (error) {
            if (error.status === 401) {
                navigate('/login')
            } else {
                setErrors(parseErrors(error))
            }
        } finally {
            setSaving(false)
        }
    }

    const renderShell = function(content){
        return <>
            <div className='admin-dashboard'>
                <div className='admin-main'>
                    <AdminHeader/>
                    <div className='admin-content'>
                        {content}
                    </div>
                </div>
            </div>
        </>
    }

    const renderField = function(name, label, unit, step){
        return (
            <div className='pricing-field' key={name}>
                <label htmlFor={name}>{label}</label>
                <div className='pricing-input'>
                    {unit === '$' && <span className='unit'>$</span>}
                    <input
                        id={name}
                        name={name}
                        type='number'
                        min='0'
                        step={step}
                        value={values[name]}
                        onChange={handleChange}
                        disabled={!canEdit}
                    />
                    {unit !== '$' && <span className='unit'>{unit}</span>}
                </div>
                {errors[name] && <p className='field-error'>{errors[name]}</p>}
            </div>
        )
    }

    if (loading) {
        return renderShell(<p>Loading pricing...</p>)
    }

    if (loadFailed || !values) {
        return renderShell(
            <div className='pricing-page'>
                <h1>Something went wrong</h1>
                <p>Pricing could not be loaded right now. Please try again.</p>
                <button type='button' className='pricing-back' onClick={function(){ navigate('/admin') }}>Back to Admin Dashboard</button>
            </div>
        )
    }

    return renderShell(
        <div className='pricing-page'>

            <button type='button' className='pricing-back' onClick={function(){ navigate('/admin') }}>
                ← Back to Admin Dashboard
            </button>

            <div className='pricing-head'>
                <h1>Pricing</h1>
                <p>These values are used for customer quotes and for new shipments. Shipments already created keep the price they were given.</p>
            </div>

            {!canEdit && (
                <p className='pricing-note'>Your role can view pricing but cannot change it.</p>
            )}

            <form className='pricing-form' onSubmit={handleSubmit}>

                <section className='pricing-card'>
                    <h3>Delivery rates</h3>
                    <p className='card-hint'>The base price covers the included weight. Weight above that is charged per kg.</p>

                    {DELIVERY_ROWS.map(function(row){
                        return (
                            <div className='pricing-row' key={row.key}>
                                <div className='row-title'>
                                    <strong>{row.label}</strong>
                                    <span>{row.days}</span>
                                </div>
                                <div className='pricing-fields'>
                                    {renderField(`price_${row.key}`, 'Base price', '$', '0.01')}
                                    {renderField(`per_kg_${row.key}`, 'Extra per kg', '$', '0.01')}
                                </div>
                            </div>
                        )
                    })}
                </section>

                <section className='pricing-card'>
                    <h3>Freight mode</h3>
                    <p className='card-hint'>100% keeps the price the same. 115% adds 15%.</p>
                    <div className='pricing-fields wide'>
                        {MODE_FIELDS.map(function(field){
                            return renderField(field.name, field.label, '%', '1')
                        })}
                    </div>
                </section>

                <section className='pricing-card'>
                    <h3>Container method</h3>
                    <p className='card-hint'>Applied on top of the freight mode percentage.</p>
                    <div className='pricing-fields'>
                        {METHOD_FIELDS.map(function(field){
                            return renderField(field.name, field.label, '%', '1')
                        })}
                    </div>
                </section>

                <section className='pricing-card'>
                    <h3>Charges</h3>
                    <p className='card-hint'>Fuel surcharge is a percentage of the total. Insurance is a flat fee on every shipment.</p>
                    <div className='pricing-fields wide'>
                        {renderField('fuel_percent', 'Fuel surcharge', '%', '1')}
                        {renderField('insurance_cents', 'Insurance fee', '$', '0.01')}
                        {renderField('included_kg', 'Included weight', 'kg', '0.01')}
                    </div>
                </section>

                {errors.general && <p className='field-error'>{errors.general}</p>}

                {canEdit && (
                    <div className='pricing-actions'>
                        <button type='submit' disabled={saving}>
                            {saving ? 'Saving...' : 'Save pricing'}
                        </button>
                        {saved && <span className='saved-note'>Pricing saved.</span>}
                    </div>
                )}

                {meta.updated_by_name && (
                    <p className='pricing-meta'>
                        Last updated by {meta.updated_by_name} on {formatDateTime(meta.updated_at)}
                    </p>
                )}

            </form>

        </div>
    )
}

export default AdminPricing;