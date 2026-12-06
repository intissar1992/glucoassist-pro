import axios from 'axios';

export const insulinCatalog = [
    {
        key: 'lispro',
        shortName: 'Humalog (Lispro)',
        title: 'Insuline Lispro (Humalog / Admelog)',
        type: 'Ultra-rapide',
        onset: '15 min',
        peak: '30 à 90 min',
        duration: '3 à 5 h',
        searchTerm: 'insulin lispro',
        fallbackNote: 'À injecter juste avant le repas (0 à 15 min) pour couvrir les glucides.',
    },
    {
        key: 'asparte',
        shortName: 'NovoRapid (Asparte)',
        title: 'Insuline Asparte (NovoRapid)',
        type: 'Ultra-rapide',
        onset: '10 à 20 min',
        peak: '1 à 3 h',
        duration: '3 à 5 h',
        searchTerm: 'insulin aspart',
        fallbackNote: 'Insuline rapide adaptée aux bolus repas et aux corrections glycémiques.',
    },
    {
        key: 'fiasp',
        shortName: 'Fiasp (Asparte rapide)',
        title: 'Insuline Fiasp (Fast-acting Aspart)',
        type: 'Ultra-rapide+',
        onset: '5 min',
        peak: '1 à 2 h',
        duration: '3 à 4 h',
        searchTerm: 'insulin aspart',
        fallbackNote: 'Action ultra-précoce dès 5 minutes après injection sous-cutanée.',
    },
    {
        key: 'glulisine',
        shortName: 'Apidra (Glulisine)',
        title: 'Insuline Glulisine (Apidra)',
        type: 'Ultra-rapide',
        onset: '10 à 15 min',
        peak: '1 à 2 h',
        duration: '3 à 4 h',
        searchTerm: 'insulin glulisine',
        fallbackNote: 'À administrer dans les 15 minutes précédant le début du repas.',
    },
    {
        key: 'glargine',
        shortName: 'Lantus / Toujeo (Glargine)',
        title: 'Insuline Glargine (Lantus / Toujeo)',
        type: 'Lente (Basale)',
        onset: '1 à 2 h',
        peak: 'Sans pic',
        duration: '24 h',
        searchTerm: 'insulin glargine',
        fallbackNote: 'Insuline basale de fond : ne pas utiliser pour un bolus repas.',
    },
];

export async function getInsulinInfo(drugKey) {
    const base = insulinCatalog.find((i) => i.key === drugKey) || insulinCatalog[0];

    try {
        const { data } = await axios.get('https://api.fda.gov/drug/label.json', {
            params: {
                search: `openfda.generic_name:"${base.searchTerm}"`,
                limit: 1,
            },
            timeout: 5500,
        });

        const item = data?.results?.[0] || {};
        const indication = item.indications_and_usage?.[0]?.slice(0, 340);
        const dosage = item.dosage_and_administration?.[0]?.slice(0, 340);

        return {
            ...base,
            indication: indication ? `${indication}...` : base.fallbackNote,
            administration: dosage ? `${dosage}...` : base.fallbackNote,
        };
    } catch {
        return {
            ...base,
            indication: base.fallbackNote,
            administration: 'Respecter strictement la prescription de votre diabétologue.',
        };
    }
}