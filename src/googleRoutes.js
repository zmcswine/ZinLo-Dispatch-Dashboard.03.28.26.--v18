const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY

export const googleRoutesEnabled = Boolean(GOOGLE_MAPS_API_KEY)

async function computeDrivingMiles(origin, destination) {
  if (!googleRoutesEnabled) {
    throw new Error('Google Maps Routes API key is missing.')
  }
  if (!origin || !destination) {
    throw new Error('Both origin and destination addresses are required.')
  }

  const response = await fetch('https://routes.googleapis.com/directions/v2:computeRoutes', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': GOOGLE_MAPS_API_KEY,
      'X-Goog-FieldMask': 'routes.distanceMeters,routes.duration',
    },
    body: JSON.stringify({
      origin: {
        address: origin,
      },
      destination: {
        address: destination,
      },
      travelMode: 'DRIVE',
      routingPreference: 'TRAFFIC_UNAWARE',
      units: 'IMPERIAL',
    }),
  })

  if (!response.ok) {
    const text = await response.text()
    throw new Error(text || 'Route lookup failed.')
  }

  const data = await response.json()
  const distanceMeters = data?.routes?.[0]?.distanceMeters

  if (!distanceMeters) {
    throw new Error('No route distance was returned for these addresses.')
  }

  return distanceMeters / 1609.344
}

export async function calculateMileageFromAddresses({
  originDeadheadAddress,
  shipperAddress,
  receiverAddress,
  destinationDeadheadAddress,
}) {
  const odh = originDeadheadAddress && shipperAddress
    ? await computeDrivingMiles(originDeadheadAddress, shipperAddress)
    : 0

  const loadedMiles = shipperAddress && receiverAddress
    ? await computeDrivingMiles(shipperAddress, receiverAddress)
    : 0

  const ddh = receiverAddress && destinationDeadheadAddress
    ? await computeDrivingMiles(receiverAddress, destinationDeadheadAddress)
    : 0

  const allMiles = odh + loadedMiles + ddh

  return {
    odh,
    loadedMiles,
    ddh,
    allMiles,
  }
}
