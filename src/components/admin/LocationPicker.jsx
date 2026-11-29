

import { COUNTRIES, getCities, parseLocation, buildLocation } from './HubLocations.js'

const LocationPicker = function({ value, onChange, extras }){

    const { country, city } = parseLocation(value, extras)
    const cities = getCities(country, extras)

    const handleCountry = function(e){
        onChange(buildLocation(e.target.value, ''))
    }

    const handleCity = function(e){
        onChange(buildLocation(country, e.target.value))
    }

    return <>
        <select value={country} onChange={handleCountry}>
            <option value=''>Select country</option>
            {COUNTRIES.map(function(name){
                return <option key={name} value={name}>{name}</option>
            })}
        </select>

        <select value={city} onChange={handleCity} disabled={!country}>
            <option value=''>{country ? 'Country only (no city yet)' : 'Select a country first'}</option>
            {cities.map(function(name){
                return <option key={name} value={name}>{name}</option>
            })}
        </select>
    </>
}

export default LocationPicker;