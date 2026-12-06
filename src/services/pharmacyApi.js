import axios from 'axios';

export async function geocodeAddress(address) {
    try {
        const { data } = await axios.get('https://data.geopf.fr/geocodage/search', {
            params: { q: address, limit: 1 },
            timeout: 6000,
        });
        const hit = data?.features?.[0];
        if (hit) {
            const [lon, lat] = hit.geometry.coordinates;
            return { lat, lon, label: hit.properties.label };
        }
    } catch {
        // Secours Photon
    }

    const { data } = await axios.get('https://photon.komoot.io/api/', {
        params: { q: address, limit: 1 },
        timeout: 6000,
    });
    const feat = data?.features?.[0];
    if (!feat) {
        throw new Error('Ville ou adresse introuvable.');
    }
    const [lon, lat] = feat.geometry.coordinates;
    return {
        lat,
        lon,
        label: feat.properties.name || address,
    };
}

function getDistanceKm(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) ** 2;
    return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
}

async function fetchViaPhoton(lat, lon, radius) {
    const { data } = await axios.get('https://photon.komoot.io/api/', {
        params: { q: 'pharmacie', lat, lon, limit: 25 },
        timeout: 7000,
    });

    const maxKm = radius / 1000 + 1;
    return (data?.features || [])
        .map((f, idx) => {
            const [pLon, pLat] = f.geometry.coordinates;
            const dist = getDistanceKm(lat, lon, pLat, pLon);
            if (dist > maxKm) return null;

            const props = f.properties || {};
            const street = [props.housenumber, props.street].filter(Boolean).join(' ');
            const city = [props.postcode, props.city].filter(Boolean).join(' ');

            return {
                id: `ph-${props.osm_id || idx}`,
                name: props.name || 'Pharmacie',
                address: [street, city].filter(Boolean).join(', ') || 'Adresse sur carte',
                phone: 'Disponible sur place',
                lat: pLat,
                lon: pLon,
                distanceKm: dist,
            };
        })
        .filter(Boolean)
        .sort((a, b) => a.distanceKm - b.distanceKm);
}

async function fetchViaOverpass(lat, lon, radius) {
    const query = `[out:json][timeout:10];(node["amenity"="pharmacy"](around:${radius},${lat},${lon});way["amenity"="pharmacy"](around:${radius},${lat},${lon}););out center 25;`;
    const servers = [
        'https://overpass-api.de/api/interpreter',
        'https://overpass.kumi.systems/api/interpreter',
    ];

    for (const url of servers) {
        try {
            const { data } = await axios.post(url, `data=${encodeURIComponent(query)}`, {
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                timeout: 6500,
            });

            const list = (data?.elements || [])
                .map((el) => {
                    const pLat = el.lat ?? el.center?.lat;
                    const pLon = el.lon ?? el.center?.lon;
                    if (!pLat || !pLon) return null;
                    const tags = el.tags || {};
                    const street = [tags['addr:housenumber'], tags['addr:street']].filter(Boolean).join(' ');
                    const city = [tags['addr:postcode'], tags['addr:city']].filter(Boolean).join(' ');
                    return {
                        id: `osm-${el.id}`,
                        name: tags.name || 'Pharmacie',
                        address: [street, city].filter(Boolean).join(', ') || 'Adresse sur carte',
                        phone: tags.phone || tags['contact:phone'] || 'Non renseigné',
                        lat: pLat,
                        lon: pLon,
                        distanceKm: getDistanceKm(lat, lon, pLat, pLon),
                    };
                })
                .filter(Boolean)
                .sort((a, b) => a.distanceKm - b.distanceKm);

            if (list.length > 0) return list;
        } catch {
            // Serveur suivant
        }
    }
    return [];
}

export async function fetchPharmacies(lat, lon, radius = 2000) {
    const [photonRes, overpassRes] = await Promise.all([
        fetchViaPhoton(lat, lon, radius).catch(() => []),
        fetchViaOverpass(lat, lon, radius).catch(() => []),
    ]);

    if (overpassRes.length > 0) return overpassRes;
    if (photonRes.length > 0) return photonRes;

    const deg = (radius / 111000) * 1.5;
    const viewbox = `${lon - deg},${lat + deg},${lon + deg},${lat - deg}`;
    const { data } = await axios.get('https://nominatim.openstreetmap.org/search', {
        params: { q: 'pharmacy', format: 'json', addressdetails: 1, bounded: 1, viewbox, limit: 20 },
        timeout: 7000,
    });

    return (data || [])
        .map((item) => {
            const pLat = parseFloat(item.lat);
            const pLon = parseFloat(item.lon);
            return {
                id: `nom-${item.place_id}`,
                name: item.name || 'Pharmacie',
                address: item.display_name.split(',').slice(0, 3).join(','),
                phone: 'Voir sur place',
                lat: pLat,
                lon: pLon,
                distanceKm: getDistanceKm(lat, lon, pLat, pLon),
            };
        })
        .sort((a, b) => a.distanceKm - b.distanceKm);
}