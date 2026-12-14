import { useTranslation } from 'react-i18next'
import { useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import { compactPrice, formatPrice } from '@/lib/format'
import { localized } from '@/lib/localize'
import { ATTRIBUTION, MOROCCO_CENTER, TILE_URL } from '@/lib/map'

function priceIcon(marker, active) {
  return L.divIcon({
    className: `price-marker${active ? ' is-active' : ''}`,
    html: `<div>${compactPrice(marker.price)}</div>`,
    iconSize: [0, 0],
  })
}

/** Reports the visible bounding box ("south,west,north,east") after the user pans/zooms. */
function BoundsWatcher({ onChange }) {
  const map = useMapEvents({
    moveend() {
      // Ignore moves we triggered ourselves (fitting to results); only react to the user.
      if (map.__programmatic) return
      const b = map.getBounds()
      onChange?.([b.getSouth(), b.getWest(), b.getNorth(), b.getEast()].map((n) => n.toFixed(4)).join(','))
    },
  })
  return null
}

/** Fits the map to the markers when the filter set (not the bbox) changes. */
function FitToMarkers({ markers }) {
  const map = useMap()
  useEffect(() => {
    if (!markers.length) return
    map.__programmatic = true
    if (markers.length === 1) map.setView([markers[0].lat, markers[0].lng], 14, { animate: false })
    else map.fitBounds(L.latLngBounds(markers.map((m) => [m.lat, m.lng])), { padding: [48, 48], maxZoom: 14, animate: false })
    const t = setTimeout(() => { map.__programmatic = false }, 50)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [markers, map])
  return null
}

export default function PropertyMap({ markers = [], activeId, onMarkerHover, onBoundsChange, className, single = false, zoom = 6 }) {
  useTranslation() // re-render popups on language change
  const center = useMemo(() => (markers[0] ? [markers[0].lat, markers[0].lng] : MOROCCO_CENTER), [markers])

  return (
    <MapContainer center={center} zoom={single ? 15 : zoom} scrollWheelZoom={!single} className={className} style={{ height: '100%', width: '100%' }}>
      <TileLayer url={TILE_URL} attribution={ATTRIBUTION} maxZoom={19} />
      {!single && <FitToMarkers markers={markers} />}
      {onBoundsChange && <BoundsWatcher onChange={onBoundsChange} />}
      {markers.map((m) => (
        <Marker
          key={m.id}
          position={[m.lat, m.lng]}
          icon={priceIcon(m, m.id === activeId)}
          zIndexOffset={m.id === activeId ? 1000 : 0}
          eventHandlers={{
            mouseover: () => onMarkerHover?.(m.id),
            mouseout: () => onMarkerHover?.(null),
          }}
        >
          {!single && (
            <Popup closeButton={false} offset={[0, -28]}>
              <Link to={`/properties/${m.slug}`} className="block text-inherit no-underline">
                {m.thumb && <img src={m.thumb} alt="" className="h-32 w-full object-cover" />}
                <div className="p-3">
                  <p className="text-sm font-bold text-navy-900">{formatPrice(m.price, m.currency, m.rent_period)}</p>
                  <p className="mt-0.5 line-clamp-2 text-xs text-slate-600" dir="auto">{localized(m.title)}</p>
                </div>
              </Link>
            </Popup>
          )}
        </Marker>
      ))}
    </MapContainer>
  )
}
