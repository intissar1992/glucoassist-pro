import React, { useState, useEffect, useRef } from 'react';
import L from 'leaflet';
import { MapPin, Navigation, Phone, ExternalLink } from 'lucide-react';
import { geocodeAddress, fetchPharmacies } from '../services/pharmacyApi';

const userMarkerIcon = L.divIcon({
    className: '',
    html: `<div style="background:#087e8b;width:20px;height:20px;border-radius:50%;border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.45);"></div>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
});

const pharmacyMarkerIcon = L.divIcon({
    className: '',
    html: `<div style="background:#065f5b;color:white;font-weight:900;font-size:15px;width:28px;height:28px;border-radius:9px;display:flex;align-items:center;justify-content:center;border:2px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.35);">+</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
});

export default function CartePharmacies() {
    const mapRef = useRef(null);
    const mapInstance = useRef(null);
    const layerGroup = useRef(null);

    const [address, setAddress] = useState('Noisy-le-Grand');
    const [radius, setRadius] = useState(2000);
    const [coords, setCoords] = useState({ lat: 48.8477, lon: 2.5528, label: 'Noisy-le-Grand' });
    const [pharmacies, setPharmacies] = useState([]);
    const [loadingMap, setLoadingMap] = useState(false);
    const [mapError, setMapError] = useState('');

    useEffect(() => {
        if (!mapRef.current || mapInstance.current) return;

        const map = L.map(mapRef.current).setView([coords.lat, coords.lon], 14);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; OpenStreetMap',
        }).addTo(map);

        layerGroup.current = L.layerGroup().addTo(map);
        mapInstance.current = map;

        const timer = setTimeout(() => map.invalidateSize(), 200);
        return () => {
            clearTimeout(timer);
            map.remove();
            mapInstance.current = null;
        };
    }, []);

    useEffect(() => {
        let active = true;

        async function load() {
            setLoadingMap(true);
            setMapError('');
            try {
                const list = await fetchPharmacies(coords.lat, coords.lon, radius);
                if (!active) return;
                setPharmacies(list);

                if (mapInstance.current && layerGroup.current) {
                    mapInstance.current.invalidateSize();
                    layerGroup.current.clearLayers();
                    mapInstance.current.setView([coords.lat, coords.lon], radius <= 1500 ? 15 : 13);

                    L.marker([coords.lat, coords.lon], { icon: userMarkerIcon })
                        .bindPopup(`<strong>Position :</strong> ${coords.label}`)
                        .addTo(layerGroup.current);

                    list.forEach((p) => {
                        L.marker([p.lat, p.lon], { icon: pharmacyMarkerIcon })
                            .bindPopup(`<strong>${p.name}</strong><br/>${p.address}<br/><strong>${p.distanceKm} km</strong>`)
                            .addTo(layerGroup.current);
                    });
                }
            } catch {
                if (active) setMapError('Erreur réseau lors de la recherche. Réessayez.');
            } finally {
                if (active) setLoadingMap(false);
            }
        }

        load();
        return () => {
            active = false;
        };
    }, [coords, radius]);

    async function searchByAddress(e) {
        e.preventDefault();
        if (!address.trim()) return;
        setLoadingMap(true);
        setMapError('');
        try {
            const loc = await geocodeAddress(address);
            setCoords(loc);
        } catch (err) {
            setMapError(err.message);
            setLoadingMap(false);
        }
    }

    function useGps() {
        if (!navigator.geolocation) {
            setMapError('Géolocalisation non supportée par ce navigateur.');
            return;
        }
        setLoadingMap(true);
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                setCoords({
                    lat: pos.coords.latitude,
                    lon: pos.coords.longitude,
                    label: 'Ma position GPS actuelle',
                });
            },
            () => {
                setMapError('GPS non autorisé. Saisissez le nom de votre ville.');
                setLoadingMap(false);
            }
        );
    }

    return (
        <section className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
                        <MapPin className="w-5 h-5 text-teal-700" />
                        Pharmacies à proximité (IGN + OpenStreetMap + Photon)
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                        Zone active : <strong>{coords.label}</strong> —{' '}
                        <span className="text-teal-700 font-bold">{pharmacies.length} pharmacie(s) trouvée(s)</span>
                    </p>
                </div>

                <form onSubmit={searchByAddress} className="flex flex-wrap items-center gap-2">
                    <input
                        type="text"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="Ville ou adresse..."
                        className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-teal-600 focus:outline-none"
                    />
                    <select
                        value={radius}
                        onChange={(e) => setRadius(Number(e.target.value))}
                        className="rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white font-semibold"
                    >
                        <option value={1500}>1,5 km</option>
                        <option value={3000}>3 km</option>
                        <option value={5000}>5 km</option>
                    </select>
                    <button
                        type="submit"
                        className="bg-gradient-to-r from-[#065f5b] to-[#087e8b] hover:opacity-95 text-white font-bold px-4 py-2 rounded-xl text-sm cursor-pointer"
                    >
                        Rechercher
                    </button>
                    <button
                        type="button"
                        onClick={useGps}
                        className="inline-flex items-center gap-1.5 border border-slate-300 bg-white hover:bg-slate-50 px-3.5 py-2 rounded-xl text-sm font-bold text-slate-700 cursor-pointer"
                    >
                        <Navigation className="w-4 h-4 text-teal-700" /> GPS
                    </button>
                </form>
            </div>

            {mapError && <p className="text-xs text-rose-600 font-bold">{mapError}</p>}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-8 h-96 rounded-2xl overflow-hidden border border-slate-200 relative shadow-inner">
                    <div ref={mapRef} className="w-full h-full" />
                    {loadingMap && (
                        <div className="absolute inset-0 bg-white/80 z-20 flex items-center justify-center text-sm font-extrabold text-[#065f5b]">
                            Chargement des pharmacies sur la carte...
                        </div>
                    )}
                </div>

                <div className="lg:col-span-4 h-96 overflow-y-auto border border-slate-200 rounded-2xl divide-y divide-slate-100 bg-white">
                    {pharmacies.length === 0 && !loadingMap ? (
                        <p className="p-5 text-xs text-slate-500">Aucune pharmacie trouvée dans ce rayon.</p>
                    ) : (
                        pharmacies.map((p) => (
                            <div
                                key={p.id}
                                onClick={() => mapInstance.current?.setView([p.lat, p.lon], 16)}
                                className="p-4 hover:bg-teal-50/70 cursor-pointer transition space-y-1"
                            >
                                <div className="flex items-start justify-between gap-2">
                                    <p className="text-sm font-extrabold text-slate-900">{p.name}</p>
                                    <span className="shrink-0 text-xs font-mono-num font-extrabold text-teal-900 bg-teal-100 px-2 py-0.5 rounded-lg">
                                        {p.distanceKm} km
                                    </span>
                                </div>
                                <p className="text-xs text-slate-600">{p.address}</p>
                                <div className="flex items-center justify-between pt-1 text-[11px] text-slate-500">
                                    <span className="inline-flex items-center gap-1">
                                        <Phone className="w-3 h-3" /> {p.phone}
                                    </span>
                                    <a
                                        href={`https://www.openstreetmap.org/?mlat=${p.lat}&mlon=${p.lon}#map=17/${p.lat}/${p.lon}`}
                                        target="_blank"
                                        rel="noreferrer"
                                        onClick={(e) => e.stopPropagation()}
                                        className="inline-flex items-center gap-1 text-[#087e8b] font-bold hover:underline"
                                    >
                                        Itinéraire <ExternalLink className="w-3 h-3" />
                                    </a>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </section>
    );
}