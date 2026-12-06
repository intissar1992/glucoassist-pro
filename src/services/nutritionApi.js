import axios from 'axios';

const ciqualUrl =
    'https://tabular-api.data.gouv.fr/api/resources/5369884a-9456-4847-b005-8d2e204628d1/data/';

function cleanNumber(val) {
    if (val === null || val === undefined || val === '' || val === '-' || val === 'traces') return 0;
    const num = parseFloat(String(val).replace('<', '').replace(',', '.').trim());
    return isNaN(num) ? 0 : Math.round(num * 10) / 10;
}

export async function searchOpenFoodFacts(query) {
    const q = query.trim();
    if (!q) return [];

    if (/^\d{8,14}$/.test(q)) {
        const { data } = await axios.get(`https://world.openfoodfacts.org/api/v0/product/${q}.json`, {
            timeout: 7000,
        });
        if (!data?.product) return [];

        const p = data.product;
        return [
            {
                id: `off-${p.code || q}`,
                name: p.product_name_fr || p.product_name || `Produit ${q}`,
                source: 'Open Food Facts',
                carbsPer100g: cleanNumber(p.nutriments?.carbohydrates_100g),
                sugarsPer100g: cleanNumber(p.nutriments?.sugars_100g),
            },
        ];
    }

    const { data } = await axios.get('https://fr.openfoodfacts.org/cgi/search.pl', {
        params: {
            search_terms: q,
            search_simple: 1,
            action: 'process',
            json: 1,
            page_size: 12,
            fields: 'code,product_name,product_name_fr,nutriments',
        },
        timeout: 7500,
    });

    return (data?.products || [])
        .filter(
            (p) =>
                (p.product_name_fr || p.product_name) &&
                p.nutriments &&
                p.nutriments.carbohydrates_100g !== undefined
        )
        .map((p, i) => ({
            id: `off-${p.code || i}-${q}`,
            name: p.product_name_fr || p.product_name,
            source: 'Open Food Facts',
            carbsPer100g: cleanNumber(p.nutriments.carbohydrates_100g),
            sugarsPer100g: cleanNumber(p.nutriments.sugars_100g),
        }));
}

export async function searchCiqual(query) {
    const q = query.trim();
    if (!q || /^\d{8,14}$/.test(q)) return [];

    const { data } = await axios.get(ciqualUrl, {
        params: { alim_nom_fr__contains: q, page_size: 10 },
        timeout: 7500,
    });

    return (data?.data || []).map((row, i) => {
        const keys = Object.keys(row);
        const carbsKey = keys.find((k) => k.toLowerCase().includes('glucides'));
        const sugarsKey = keys.find((k) => k.toLowerCase().includes('sucres'));

        return {
            id: `ciqual-${row.alim_code || i}`,
            name: row.alim_nom_fr || 'Aliment',
            source: 'Ciqual ANSES',
            carbsPer100g: carbsKey ? cleanNumber(row[carbsKey]) : 0,
            sugarsPer100g: sugarsKey ? cleanNumber(row[sugarsKey]) : 0,
        };
    });
}

export async function searchAllFoods(query, source = 'ALL') {
    const jobs = [];
    if (source === 'ALL' || source === 'CIQUAL') {
        jobs.push(searchCiqual(query).catch(() => []));
    }
    if (source === 'ALL' || source === 'OFF') {
        jobs.push(searchOpenFoodFacts(query).catch(() => []));
    }
    const results = await Promise.all(jobs);
    return results.flat();
}