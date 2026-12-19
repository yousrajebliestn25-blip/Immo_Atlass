import { useEffect } from 'react'
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import { ATTRIBUTION, MOROCCO_CENTER, TILE_URL } from '@/lib/map'

const pin = L.divIcon({
  className: '',
  html: `<svg width="34" height="44" viewBox="0 0 34 44" style="transform:translate(-50%,-100%)"><path d="M17 0C7.6 0 0 7.5 0 16.8 0 29.4 17 44 17 44s17-14.6 17-27.2C34 7.5 26.4 0 17 0z" fill="#0b1b33"/><circle cx="17" cy="17" r="6.5" fill="#10b981"/></svg>`,
  iconSize: [0, 0],
})

function ClickHandler({ onChange }) {
  useMapEvents({ click: (e) => onChange(e.latlng.lat, e.latlng.lng) })
  return null
}

function Recenter({ center, zoom }) {
  const map = useMap()
  useEffect(() => {
    if (center) map.setView(center, zoom)
  }, [center?.[0], center?.[1]]) // eslint-disable-line react-hooks/exhaustive-deps
  return null
}

/** Click or drag the pin to set the listing's coordinates. */
export default function LocationPicker({ lat, lng, center, onChange }) {
  const hasPoint = lat != null && lat !== '' && lng != null && lng !== ''
  const position = hasPoint ? [Number(lat), Number(lng)] : null

  return (
    <MapContainer center={position ?? center ?? MOROCCO_CENTER} zoom={position ? 15 : center ? 12 : 5} style={{ height: '100%', width: '100%' }}>
      <TileLayer url={TILE_URL} attribution={ATTRIBUTION} maxZoom={19} />
      <ClickHandler onChange={onChange} />
      {!position && center && <Recenter center={center} zoom={12} />}
      {position && (
        <Marker position={position} icon={pin} draggable
          eventHandlers={{ dragend: (e) => { const p = e.target.getLatLng(); onChange(p.lat, p.lng) } }} />
      )}
    </MapContainer>
  )
}
