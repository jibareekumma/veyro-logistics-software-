

const HUBS = {
    'Canada': ['Toronto', 'Vancouver', 'Montreal', 'Calgary', 'Ottawa'],
    'United States': ['New York', 'Los Angeles', 'Chicago', 'Miami', 'Houston'],
    'United Kingdom': ['London', 'Manchester', 'Birmingham', 'Glasgow', 'Liverpool'],
    'Nigeria': ['Lagos', 'Abuja', 'Port Harcourt', 'Kano', 'Ibadan'],
    'Ghana': ['Accra', 'Kumasi', 'Tamale', 'Takoradi'],
    'Kenya': ['Nairobi', 'Mombasa', 'Kisumu', 'Nakuru'],
    'South Africa': ['Johannesburg', 'Cape Town', 'Durban', 'Pretoria'],
    'Germany': ['Berlin', 'Frankfurt', 'Munich', 'Hamburg', 'Cologne'],
    'France': ['Paris', 'Lyon', 'Marseille', 'Toulouse'],
    'United Arab Emirates': ['Dubai', 'Abu Dhabi', 'Sharjah']
}

const COUNTRIES = Object.keys(HUBS)

const getCities = function(country, extras){
    const base = HUBS[country] || []
    const added = (extras || [])
        .filter(function(item){
            return item.country === country && item.city && !base.includes(item.city)
        })
        .map(function(item){
            return item.city
        })
        .filter(function(city, index, list){
            return list.indexOf(city) === index
        })
    return base.concat(added)
}

const parseLocation = function(value, extras){
    if (!value) {
        return { country: '', city: '' }
    }

    const parts = value.split(', ')
    const country = parts[parts.length - 1]

    if (COUNTRIES.includes(country)) {
        const city = parts.slice(0, -1).join(', ')
        return { country: country, city: getCities(country, extras).includes(city) ? city : '' }
    }

    const match = (extras || []).find(function(item){
        return item.city === value
    })

    if (match && COUNTRIES.includes(match.country)) {
        return { country: match.country, city: match.city }
    }

    return { country: '', city: '' }
}

const buildLocation = function(country, city){
    if (!country) {
        return ''
    }
    return city ? `${city}, ${country}` : country
}

export { COUNTRIES, getCities, parseLocation, buildLocation }