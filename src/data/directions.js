import site from './site.json'

const { street, city, state } = site.visit
export const address = [street, city, state].join(', ')
const destination = encodeURIComponent(address)
export const directionsUrl = 'https://www.google.com/maps/dir/?api=1&destination=' + destination
