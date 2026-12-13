import { MapContainer, Marker, TileLayer, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

const locationIcon = L.icon({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

function LocationClickHandler({ onChange }) {
  useMapEvents({
    click(event) {
      onChange(event.latlng.lat, event.latlng.lng);
    },
  });
  return null;
}

export default function LocationPicker({ latitude, longitude, onChange }) {
  const hasSelection =
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude !== null &&
    longitude !== null;
  const center = hasSelection ? [latitude, longitude] : [20, 0];

  return (
    <div className="location-picker">
      <MapContainer center={center} zoom={hasSelection ? 13 : 2} scrollWheelZoom={false}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <LocationClickHandler onChange={onChange} />
        {hasSelection && <Marker position={center} icon={locationIcon} />}
      </MapContainer>
      <p className="map-hint">Click the map to set the dog’s last known location.</p>
    </div>
  );
}
