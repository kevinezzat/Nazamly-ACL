import React from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png'
import markerIcon from 'leaflet/dist/images/marker-icon.png'
import markerShadow from 'leaflet/dist/images/marker-shadow.png'

// Fix default icon paths for bundlers (Vite)
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
})

// Props:
// - value: {lat, lng} | null
// - onChange: (pos: {lat, lng}) => void
// - center: initial center if no value
// - zoom: initial zoom
// - locked: when true, disables pan/zoom interactions to keep map fixed
// - bounds: optional [[south, west], [north, east]] to constrain panning area
// - showZoomControl: toggle zoom control UI
// - minZoom/maxZoom: restrict zoom levels
const MapPicker = ({
  value,
  onChange,
  height = 280,
  center = { lat: 29.98695859739781, lng: 31.441313613491257 },
  zoom = 17,
  locked = false,
  bounds = null,
  showZoomControl = true,
  minZoom,
  maxZoom,
}) => {
  const containerRef = React.useRef(null)
  const mapRef = React.useRef(null)
  const markerRef = React.useRef(null)

  // Initialize map once
  React.useEffect(() => {
    if (!containerRef.current || mapRef.current) return
    const initial = value || center
    const map = L.map(containerRef.current, {
      center: [initial.lat, initial.lng],
      zoom,
      zoomControl: showZoomControl,
      dragging: !locked,
      scrollWheelZoom: !locked,
      doubleClickZoom: !locked,
      boxZoom: !locked,
      keyboard: !locked,
      touchZoom: !locked,
      minZoom: typeof minZoom === 'number' ? minZoom : undefined,
      maxZoom: typeof maxZoom === 'number' ? maxZoom : undefined,
      maxBounds: bounds ? L.latLngBounds(bounds) : undefined,
      maxBoundsViscosity: bounds ? 1.0 : undefined,
    })

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map)

    if (bounds) {
      // Fit to bounds initially if provided
      map.fitBounds(bounds, { padding: [12, 12] })
    }

    if (value) {
      markerRef.current = L.marker([value.lat, value.lng]).addTo(map)
    }

    const onClick = (e) => {
      const pos = { lat: e.latlng.lat, lng: e.latlng.lng }
      if (markerRef.current) {
        markerRef.current.setLatLng([pos.lat, pos.lng])
      } else {
        markerRef.current = L.marker([pos.lat, pos.lng]).addTo(map)
      }
      onChange && onChange(pos)
    }
    map.on('click', onClick)

    mapRef.current = map

    return () => {
      map.off('click', onClick)
      map.remove()
      mapRef.current = null
      markerRef.current = null
    }
  }, [center, value, zoom, onChange, locked, bounds, showZoomControl, minZoom, maxZoom])

  // Sync marker and view when value prop changes after init
  React.useEffect(() => {
    const map = mapRef.current
    if (!map || !value) return
    if (markerRef.current) {
      markerRef.current.setLatLng([value.lat, value.lng])
    } else {
      markerRef.current = L.marker([value.lat, value.lng]).addTo(map)
    }
    map.setView([value.lat, value.lng])
  }, [value])

  return (
    <div>
      <div
        ref={containerRef}
        style={{ width: '100%', height }}
        className="rounded border border-white/10 bg-white/5"
      />
      {value && (
        <div className="mt-2 text-xs text-gray-300">
          Selected: {value.lat.toFixed(6)}, {value.lng.toFixed(6)}
        </div>
      )}
    </div>
  )
}

export default MapPicker
