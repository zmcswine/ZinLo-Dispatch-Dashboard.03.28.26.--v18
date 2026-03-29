export const EIA_WEEKLY_DIESEL_PRICES = {
  "2026-03-16": {
    us: 5.071,
    eastCoast: 5.105,
    newEngland: 5.236,
    centralAtlantic: 5.196,
    lowerAtlantic: 5.057,
    midwest: 4.970,
    gulfCoast: 4.835,
    rockyMountain: 4.796,
    westCoast: 5.856,
    california: 6.428,
    westCoastExCalifornia: 5.556,
  }
}

const STATE_TO_EIA_REGION = {
  CT: 'newEngland', ME: 'newEngland', MA: 'newEngland', NH: 'newEngland', RI: 'newEngland', VT: 'newEngland',
  DE: 'centralAtlantic', DC: 'centralAtlantic', MD: 'centralAtlantic', NJ: 'centralAtlantic', NY: 'centralAtlantic', PA: 'centralAtlantic',
  FL: 'lowerAtlantic', GA: 'lowerAtlantic', NC: 'lowerAtlantic', SC: 'lowerAtlantic', VA: 'lowerAtlantic', WV: 'lowerAtlantic',
  IL: 'midwest', IN: 'midwest', IA: 'midwest', KS: 'midwest', KY: 'midwest', MI: 'midwest', MN: 'midwest', MO: 'midwest', NE: 'midwest', ND: 'midwest', OH: 'midwest', OK: 'midwest', SD: 'midwest', TN: 'midwest', WI: 'midwest',
  AL: 'gulfCoast', AR: 'gulfCoast', LA: 'gulfCoast', MS: 'gulfCoast', NM: 'gulfCoast', TX: 'gulfCoast',
  CO: 'rockyMountain', ID: 'rockyMountain', MT: 'rockyMountain', UT: 'rockyMountain', WY: 'rockyMountain',
  AK: 'westCoast', AZ: 'westCoast', CA: 'california', HI: 'westCoast', NV: 'westCoastExCalifornia', OR: 'westCoastExCalifornia', WA: 'westCoastExCalifornia',
}

export const baseLoads = [
  {
    id: '10854',
    broker: 'TQL',
    pickup: 'Atlanta, GA',
    delivery: 'Dallas, TX',
    driver: 'Andre',
    status: 'In Transit',
    rate: 2800,
    odh: 35,
    loadedMiles: 781,
    ddh: 18,
    truckNumber: 'T001',
    trailer: '40FT Flatbed',
    pickupDate: '2026-03-20',
    deliveryDate: '2026-03-22',
    currentLocation: 'Little Rock, AR',
    originCoords: { lat: 33.749, lng: -84.388 },
    currentCoords: { lat: 34.7465, lng: -92.2896 },
    destinationCoords: { lat: 32.7767, lng: -96.797 },
    bolNumber: 'BOL-10854',
    poNumber: 'PO-44781',
    commodity: 'Industrial equipment',
    dispatcher: 'Tasha Jones',
    factorStatus: 'Ready to Submit',
    truckMpg: 7.2,
    driverPay: 720,
    otherCost: 130,
  },
  {
    id: '10857',
    broker: 'Echo',
    pickup: 'Nashville, TN',
    delivery: 'Memphis, TN',
    driver: 'Tamika',
    status: 'Booked',
    rate: 1450,
    odh: 22,
    loadedMiles: 212,
    ddh: 14,
    truckNumber: 'T004',
    trailer: '53FT Van',
    pickupDate: '2026-03-21',
    deliveryDate: '2026-03-21',
    currentLocation: 'Nashville, TN',
    originCoords: { lat: 36.1627, lng: -86.7816 },
    currentCoords: { lat: 36.1627, lng: -86.7816 },
    destinationCoords: { lat: 35.1495, lng: -90.049 },
    bolNumber: 'BOL-10857',
    poNumber: 'PO-44803',
    commodity: 'Consumer packaged goods',
    dispatcher: 'Monique Hill',
    factorStatus: 'Draft',
    truckMpg: 8.4,
    driverPay: 290,
    otherCost: 80,
  },
  {
    id: '10861',
    broker: 'Coyote',
    pickup: 'Birmingham, AL',
    delivery: 'Houston, TX',
    driver: 'Marcus',
    status: 'At Pickup',
    rate: 3200,
    odh: 41,
    loadedMiles: 667,
    ddh: 27,
    truckNumber: 'T007',
    trailer: '40FT Flatbed',
    pickupDate: '2026-03-22',
    deliveryDate: '2026-03-23',
    currentLocation: 'Birmingham, AL',
    originCoords: { lat: 33.5186, lng: -86.8104 },
    currentCoords: { lat: 33.5186, lng: -86.8104 },
    destinationCoords: { lat: 29.7604, lng: -95.3698 },
    bolNumber: 'BOL-10861',
    poNumber: 'PO-44828',
    commodity: 'Steel coils',
    dispatcher: 'Tasha Jones',
    factorStatus: 'Funded',
    truckMpg: 6.8,
    driverPay: 860,
    otherCost: 150,
  },
]

export const checkCalls = [
  { id: 'CC-1', loadId: '10854', driver: 'Andre', type: 'Location Update', status: 'Completed', scheduledAt: '2026-03-21 09:00', notes: 'Truck moving westbound through Little Rock. ETA unchanged.' },
  { id: 'CC-2', loadId: '10854', driver: 'Andre', type: 'Morning Check Call', status: 'Due', scheduledAt: '2026-03-21 12:00', notes: 'Confirm current location, loaded status, and next fuel stop.' },
  { id: 'CC-3', loadId: '10861', driver: 'Marcus', type: 'Pickup Confirmation', status: 'Pending', scheduledAt: '2026-03-22 10:30', notes: 'Verify loaded, securement complete, and departure time.' },
]

export const brokerIntegrations = [
  { id: 'dat', name: 'DAT', status: 'Ready', mode: 'API / CSV', note: 'Use DAT credentials to import available loads and sync rate con data.' },
  { id: 'truckstop', name: 'Truckstop', status: 'Ready', mode: 'API / CSV', note: 'Use Truckstop credentials to pull loads, status, and document references.' },
]

export function safeNumber(value) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

export function getStateFromLocation(location = '') {
  const parts = String(location).split(',')
  return parts.length > 1 ? parts[parts.length - 1].trim().toUpperCase() : ''
}

export function getEiaRegionFromPickup(pickup = '') {
  const state = getStateFromLocation(pickup)
  return STATE_TO_EIA_REGION[state] || 'us'
}

export function getNearestWeeklyDieselPrice(pickupDate, pickup) {
  const region = getEiaRegionFromPickup(pickup)
  const entries = Object.entries(EIA_WEEKLY_DIESEL_PRICES)
    .sort(([a], [b]) => new Date(b) - new Date(a))

  if (!entries.length) return { weeklyDate: '', region, dieselPricePerGallon: 0 }

  const target = pickupDate ? new Date(pickupDate) : new Date(entries[0][0])

  let selected = entries[0]
  for (const entry of entries) {
    const [weekDate] = entry
    if (new Date(weekDate) <= target) {
      selected = entry
      break
    }
  }

  const [weeklyDate, priceMap] = selected
  return {
    weeklyDate,
    region,
    dieselPricePerGallon: safeNumber(priceMap[region] ?? priceMap.us ?? 0),
  }
}

export function calculateLoadMetrics(load) {
  const rate = safeNumber(load.rate)
  const odh = safeNumber(load.odh)
  const loadedMiles = safeNumber(load.loadedMiles)
  const ddh = safeNumber(load.ddh)
  const truckMpg = safeNumber(load.truckMpg || 6.5)
  const driverPay = safeNumber(load.driverPay)
  const otherCost = safeNumber(load.otherCost)
  const allMiles = odh + loadedMiles + ddh
  const cpmLoaded = loadedMiles > 0 ? rate / loadedMiles : 0
  const cpmLoadedWithDh = allMiles > 0 ? rate / allMiles : 0

  const dieselLookup = getNearestWeeklyDieselPrice(load.pickupDate, load.pickup)
  const estimatedGallons = truckMpg > 0 ? allMiles / truckMpg : 0
  const fuelCost = estimatedGallons * dieselLookup.dieselPricePerGallon

  const totalCost = fuelCost + driverPay + otherCost
  const grossProfit = rate - totalCost
  const marginPercent = rate > 0 ? (grossProfit / rate) * 100 : 0

  return {
    ...load,
    rate,
    odh,
    loadedMiles,
    ddh,
    truckMpg,
    driverPay,
    otherCost,
    fuelCost,
    allMiles,
    cpmLoaded,
    cpmLoadedWithDh,
    totalCost,
    grossProfit,
    marginPercent,
    estimatedGallons,
    dieselPricePerGallon: dieselLookup.dieselPricePerGallon,
    dieselWeeklyDate: dieselLookup.weeklyDate,
    pickupDieselRegion: dieselLookup.region,
  }
}

export function formatCurrency(amount) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
  }).format(safeNumber(amount))
}

export function formatCpm(value) {
  return safeNumber(value).toFixed(2)
}

export function formatPercent(value) {
  return `${safeNumber(value).toFixed(1)}%`
}

export function summarizeLoads(loads) {
  const calculated = loads.map(calculateLoadMetrics)
  const totalRate = calculated.reduce((sum, item) => sum + item.rate, 0)
  const totalLoadedMiles = calculated.reduce((sum, item) => sum + item.loadedMiles, 0)
  const totalAllMiles = calculated.reduce((sum, item) => sum + item.allMiles, 0)
  const totalCost = calculated.reduce((sum, item) => sum + item.totalCost, 0)
  const totalProfit = calculated.reduce((sum, item) => sum + item.grossProfit, 0)
  const totalFuelCost = calculated.reduce((sum, item) => sum + item.fuelCost, 0)
  const totalGallons = calculated.reduce((sum, item) => sum + item.estimatedGallons, 0)

  return {
    totalLoads: calculated.length,
    totalRate,
    totalLoadedMiles,
    totalAllMiles,
    totalCost,
    totalProfit,
    totalFuelCost,
    totalGallons,
    averageCpmLoaded: totalLoadedMiles > 0 ? totalRate / totalLoadedMiles : 0,
    averageCpmWithDh: totalAllMiles > 0 ? totalRate / totalAllMiles : 0,
    averageMargin: totalRate > 0 ? (totalProfit / totalRate) * 100 : 0,
    averageDieselPrice: totalGallons > 0 ? totalFuelCost / totalGallons : 0,
    readyToFactor: calculated.filter((item) => item.factorStatus === 'Ready to Submit').length,
  }
}

export function makeGoogleMapsEmbed(load) {
  const query = encodeURIComponent(`${load.currentLocation || load.pickup} trucking route to ${load.delivery}`)
  return `https://maps.google.com/maps?q=${query}&z=6&output=embed`
}
