import React, { useState, useEffect, useMemo } from 'react';
import {
    Search,
    Plus,
    Trash2,
    Calculator,
    CheckCircle2,
    AlertTriangle,
    Utensils,
    Scale,
    Pill,
    Sparkles,
    Loader2,
} from 'lucide-react';
import { searchAllFoods } from '../services/nutritionApi';
import { insulinCatalog } from '../services/openFdaApi';
import { computeBolus, calculateFromWeight, activities } from '../utils/bolusCalculator';

const quickItems = [
    { id: 'q-pain', name: 'Pain baguette', source: 'Ciqual ANSES', carbsPer100g: 56.5, sugarsPer100g: 2.1, defaultGrams: 60 },
    { id: 'q-riz', name: 'Riz blanc cuit', source: 'Ciqual ANSES', carbsPer100g: 28.2, sugarsPer100g: 0.2, defaultGrams: 150 },
    { id: 'q-pates', name: 'Pâtes cuites', source: 'Ciqual ANSES', carbsPer100g: 25.0, sugarsPer100g: 0.8, defaultGrams: 180 },
    { id: 'q-pomme', name: 'Pomme', source: 'Ciqual ANSES', carbsPer100g: 11.6, sugarsPer100g: 10.4, defaultGrams: 150 },
];

export default function AssietteBolus({ profile, onUpdateProfile, onSaveMeal }) {
    const [weightText, setWeightText] = useState(String(profile.weightKg ?? 68));
    const [ratioText, setRatioText] = useState(String(profile.ratio ?? 10));
    const [fsiText, setFsiText] = useState(String(profile.fsi ?? 0.5));
    const [glycemiaText, setGlycemiaText] = useState('1.35');
    const [cibleText, setCibleText] = useState(String(profile.cible ?? 1.05));
    const [activityKey, setActivityKey] = useState('none');

    const [query, setQuery] = useState('');
    const [sourceFilter, setSourceFilter] = useState('ALL');
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');

    const [plate, setPlate] = useState([
        { ...quickItems[1], grams: '150' },
        { ...quickItems[3], grams: '130' },
    ]);
    const [saved, setSaved] = useState(false);

    const selectedInsulin =
        insulinCatalog.find((i) => i.key === profile.insulinKey) || insulinCatalog[0];

    useEffect(() => {
        const trimmed = query.trim();
        if (trimmed.length < 2) {
            setResults([]);
            setErrorMsg('');
            return;
        }

        let cancelled = false;
        const timer = setTimeout(async () => {
            setLoading(true);
            setErrorMsg('');
            try {
                const list = await searchAllFoods(trimmed, sourceFilter);
                if (cancelled) return;
                setResults(list);
                if (list.length === 0) {
                    setErrorMsg('Aucun aliment trouvé. Essayez un autre nom ou code-barres.');
                }
            } catch {
                if (!cancelled) setErrorMsg('Erreur de connexion aux APIs nutritionnelles.');
            } finally {
                if (!cancelled) setLoading(false);
            }
        }, 350);

        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [query, sourceFilter]);

    function handleWeightInput(val) {
        setWeightText(val);
        const numWeight = parseFloat(val.replace(',', '.'));
        if (!isNaN(numWeight) && numWeight > 0) {
            const auto = calculateFromWeight(numWeight);
            setRatioText(String(auto.ratio));
            setFsiText(String(auto.fsi));
            onUpdateProfile({
                ...profile,
                weightKg: numWeight,
                ratio: auto.ratio,
                fsi: auto.fsi,
            });
        }
    }

    function handleRatioInput(val) {
        setRatioText(val);
        const num = parseFloat(val.replace(',', '.'));
        if (!isNaN(num) && num > 0) {
            onUpdateProfile({ ...profile, ratio: num });
        }
    }

    function handleFsiInput(val) {
        setFsiText(val);
        const num = parseFloat(val.replace(',', '.'));
        if (!isNaN(num) && num > 0) {
            onUpdateProfile({ ...profile, fsi: num });
        }
    }

    function handleCibleInput(val) {
        setCibleText(val);
        const num = parseFloat(val.replace(',', '.'));
        if (!isNaN(num) && num > 0) {
            onUpdateProfile({ ...profile, cible: num });
        }
    }

    async function handleManualSearch(e) {
        e.preventDefault();
        if (!query.trim()) return;
        setLoading(true);
        setErrorMsg('');
        try {
            const list = await searchAllFoods(query, sourceFilter);
            setResults(list);
            if (list.length === 0) setErrorMsg('Aucun aliment trouvé.');
        } catch {
            setErrorMsg('Impossible de joindre les APIs.');
        } finally {
            setLoading(false);
        }
    }

    function addFood(food) {
        setPlate((prev) => {
            const found = prev.find((item) => item.id === food.id);
            if (found) {
                const nextGrams = (parseFloat(found.grams) || 0) + 50;
                return prev.map((item) =>
                    item.id === food.id ? { ...item, grams: String(nextGrams) } : item
                );
            }
            return [...prev, { ...food, grams: String(food.defaultGrams || 100) }];
        });
    }

    function changeGrams(id, val) {
        setPlate((prev) =>
            prev.map((item) => (item.id === id ? { ...item, grams: val } : item))
        );
    }

    function removeFood(id) {
        setPlate((prev) => prev.filter((item) => item.id !== id));
    }

    const totals = useMemo(() => {
        return plate.reduce(
            (acc, item) => {
                const g = parseFloat(String(item.grams).replace(',', '.')) || 0;
                acc.carbs = Math.round((acc.carbs + (item.carbsPer100g * g) / 100) * 10) / 10;
                acc.sugars = Math.round((acc.sugars + (item.sugarsPer100g * g) / 100) * 10) / 10;
                return acc;
            },
            { carbs: 0, sugars: 0 }
        );
    }, [plate]);

    const bolus = useMemo(
        () =>
            computeBolus({
                totalCarbs: totals.carbs,
                glycemia: glycemiaText,
                cible: parseFloat(cibleText.replace(',', '.')) || profile.cible,
                ratio: parseFloat(ratioText.replace(',', '.')) || profile.ratio,
                fsi: parseFloat(fsiText.replace(',', '.')) || profile.fsi,
                activityKey,
                weightKg: parseFloat(weightText.replace(',', '.')) || profile.weightKg,
            }),
        [totals.carbs, glycemiaText, cibleText, ratioText, fsiText, activityKey, weightText, profile]
    );

    function saveMeal() {
        onSaveMeal({
            id: Date.now(),
            timestamp: new Date().toISOString(),
            insulinName: selectedInsulin.shortName,
            glycemia: parseFloat(glycemiaText.replace(',', '.')) || null,
            totalCarbs: totals.carbs,
            totalSugars: totals.sugars,
            ratioUsed: bolus.ratioUsed,
            fsiUsed: bolus.fsiUsed,
            mealBolus: bolus.mealBolus,
            totalBolus: bolus.totalBolus,
            items: plate.map((i) => ({ ...i, grams: parseFloat(i.grams) || 0 })),
        });
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
    }

    return (
        <div className="space-y-6 max-w-6xl mx-auto">
            {/* 1. INSULINE UTILISÉE EN HAUT */}
            <section className="bg-gradient-to-r from-[#065f5b] via-[#0b726f] to-[#087e8b] text-white rounded-3xl p-5 sm:p-6 shadow-lg">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="space-y-1">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-teal-100">
                            <Pill className="w-4 h-4 text-amber-300" /> Insuline utilisée pour ce bolus
                        </span>
                        <h2 className="text-xl font-extrabold">{selectedInsulin.title}</h2>
                        <p className="text-xs text-teal-50/90">
                            Action : <strong>{selectedInsulin.type}</strong> • Début :{' '}
                            <strong>{selectedInsulin.onset}</strong> • Pic :{' '}
                            <strong>{selectedInsulin.peak}</strong> • Durée :{' '}
                            <strong>{selectedInsulin.duration}</strong>
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                        {insulinCatalog
                            .filter((ins) => ins.key !== 'glargine')
                            .map((ins) => (
                                <button
                                    key={ins.key}
                                    type="button"
                                    onClick={() => onUpdateProfile({ ...profile, insulinKey: ins.key })}
                                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${profile.insulinKey === ins.key
                                        ? 'bg-white text-[#065f5b] shadow-md'
                                        : 'bg-[#044744]/75 hover:bg-[#044744] text-white border border-white/20'
                                        }`}
                                >
                                    {ins.shortName}
                                </button>
                            ))}
                    </div>
                </div>
            </section>

            {/* 2. POIDS & PARAMÈTRES */}
            <section className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                        <Scale className="w-5 h-5 text-teal-700" />
                        Poids & Paramètres de calcul
                    </h2>
                    <span className="text-xs bg-teal-50 text-teal-800 border border-teal-200 px-3 py-1 rounded-full font-semibold">
                        Saisie libre — recalcul instantané
                    </span>
                </div>

                <div className="p-4 rounded-2xl bg-gradient-to-r from-teal-50 via-emerald-50/60 to-cyan-50 border border-teal-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                        <label htmlFor="weightInput" className="block text-xs font-extrabold uppercase text-teal-950">
                            Votre poids (kg) — ajuste automatiquement le Ratio et le FSI
                        </label>
                        <p className="text-xs text-slate-600 mt-0.5">
                            Règle clinique des 500 (glucides) et 1800 (sensibilité à l’insuline).
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <input
                            id="weightInput"
                            type="text"
                            inputMode="decimal"
                            value={weightText}
                            onChange={(e) => handleWeightInput(e.target.value)}
                            placeholder="Ex: 68"
                            className="w-28 rounded-xl border-2 border-teal-700 bg-white px-3.5 py-2 text-center font-mono-num text-lg font-extrabold text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-400"
                        />
                        <span className="text-sm font-bold text-teal-950">kg</span>
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                    <div>
                        <label htmlFor="ratioInput" className="block text-xs font-bold text-slate-700 mb-1">
                            Ratio (1 U pour X g)
                        </label>
                        <input
                            id="ratioInput"
                            type="text"
                            inputMode="decimal"
                            value={ratioText}
                            onChange={(e) => handleRatioInput(e.target.value)}
                            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono-num text-base font-extrabold text-teal-950 focus:border-teal-600 focus:outline-none"
                        />
                    </div>

                    <div>
                        <label htmlFor="fsiInput" className="block text-xs font-bold text-slate-700 mb-1">
                            FSI (g/L par 1 U)
                        </label>
                        <input
                            id="fsiInput"
                            type="text"
                            inputMode="decimal"
                            value={fsiText}
                            onChange={(e) => handleFsiInput(e.target.value)}
                            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono-num text-base font-extrabold text-teal-950 focus:border-teal-600 focus:outline-none"
                        />
                    </div>

                    <div>
                        <label htmlFor="glyInput" className="block text-xs font-bold text-slate-700 mb-1">
                            Glycémie actuelle (g/L)
                        </label>
                        <input
                            id="glyInput"
                            type="text"
                            inputMode="decimal"
                            value={glycemiaText}
                            onChange={(e) => setGlycemiaText(e.target.value)}
                            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono-num text-base font-extrabold text-[#087e8b] focus:border-teal-600 focus:outline-none"
                        />
                    </div>

                    <div>
                        <label htmlFor="cibleInput" className="block text-xs font-bold text-slate-700 mb-1">
                            Glycémie cible (g/L)
                        </label>
                        <input
                            id="cibleInput"
                            type="text"
                            inputMode="decimal"
                            value={cibleText}
                            onChange={(e) => handleCibleInput(e.target.value)}
                            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono-num text-base font-extrabold text-slate-900 focus:border-teal-600 focus:outline-none"
                        />
                    </div>

                    <div>
                        <label htmlFor="sportSelect" className="block text-xs font-bold text-slate-700 mb-1">
                            Activité physique
                        </label>
                        <select
                            id="sportSelect"
                            value={activityKey}
                            onChange={(e) => setActivityKey(e.target.value)}
                            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-bold text-slate-900 focus:border-teal-600 focus:outline-none"
                        >
                            {Object.entries(activities).map(([key, item]) => (
                                <option key={key} value={key}>
                                    {item.label}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {bolus.alert && (
                    <div
                        role="alert"
                        className={`flex items-start gap-2.5 rounded-2xl p-3.5 text-xs font-semibold ${bolus.alert.type === 'danger'
                            ? 'bg-rose-50 text-rose-900 border border-rose-200'
                            : 'bg-amber-50 text-amber-900 border border-amber-200'
                            }`}
                    >
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{bolus.alert.message}</span>
                    </div>
                )}
            </section>

            {/* 3. RECHERCHE INSTANTANÉE (APIs) & ASSIETTE */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <section className="lg:col-span-6 bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm">
                    <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2 mb-3">
                        <Search className="w-5 h-5 text-teal-700" />
                        Chercher un aliment (Open Food Facts & Ciqual)
                    </h2>

                    <div className="flex flex-wrap items-center gap-1.5 mb-4">
                        {quickItems.map((item) => (
                            <button
                                key={item.id}
                                type="button"
                                onClick={() => addFood(item)}
                                className="text-xs bg-teal-50 hover:bg-teal-100 text-teal-900 font-semibold px-3 py-1 rounded-full border border-teal-200 transition cursor-pointer"
                            >
                                + {item.name}
                            </button>
                        ))}
                    </div>

                    <form onSubmit={handleManualSearch} className="flex flex-col sm:flex-row gap-2">
                        <div className="relative flex-1">
                            <input
                                type="text"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder="Tapez un aliment (ex: banane, nutella, riz)..."
                                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-teal-600 focus:outline-none"
                            />
                            {loading && (
                                <Loader2 className="w-4 h-4 text-teal-700 animate-spin absolute right-3 top-3" />
                            )}
                        </div>
                        <select
                            value={sourceFilter}
                            onChange={(e) => setSourceFilter(e.target.value)}
                            className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white font-medium"
                        >
                            <option value="ALL">Toutes bases</option>
                            <option value="OFF">Open Food Facts</option>
                            <option value="CIQUAL">Ciqual ANSES</option>
                        </select>
                        <button
                            type="submit"
                            disabled={loading}
                            className="bg-gradient-to-r from-[#065f5b] to-[#087e8b] hover:opacity-95 text-white font-bold px-4 py-2.5 rounded-xl text-sm transition cursor-pointer"
                        >
                            Chercher
                        </button>
                    </form>

                    {errorMsg && <p className="mt-3 text-xs text-amber-700 font-semibold">{errorMsg}</p>}

                    {results.length > 0 && (
                        <ul className="mt-4 divide-y divide-slate-100 max-h-64 overflow-y-auto border border-slate-200 rounded-2xl bg-white">
                            {results.map((food) => (
                                <li key={food.id} className="p-3 flex items-center justify-between gap-2 hover:bg-teal-50/50">
                                    <div className="min-w-0">
                                        <p className="text-sm font-bold text-slate-900 truncate">{food.name}</p>
                                        <p className="text-xs text-slate-500 font-mono-num">
                                            <span
                                                className={`font-bold ${food.source === 'Open Food Facts' ? 'text-[#087e8b]' : 'text-emerald-700'
                                                    }`}
                                            >
                                                {food.source}
                                            </span>{' '}
                                            • <strong>{food.carbsPer100g} g</strong> glucides / 100g
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => addFood(food)}
                                        className="shrink-0 inline-flex items-center gap-1 bg-[#0b726f] hover:bg-[#065f5b] text-white text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer shadow-sm"
                                    >
                                        <Plus className="w-3.5 h-3.5" /> Ajouter
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>

                <section className="lg:col-span-6 bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm flex flex-col justify-between">
                    <div>
                        <div className="flex items-center justify-between mb-3">
                            <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                                <Utensils className="w-5 h-5 text-teal-700" />
                                Mon Assiette ({plate.length})
                            </h2>
                            {plate.length > 0 && (
                                <button
                                    type="button"
                                    onClick={() => setPlate([])}
                                    className="text-xs text-rose-600 hover:underline font-semibold cursor-pointer"
                                >
                                    Vider l’assiette
                                </button>
                            )}
                        </div>

                        {plate.length === 0 ? (
                            <p className="text-sm text-slate-500 py-8 text-center border border-dashed border-slate-300 rounded-2xl">
                                Ajoutez un aliment ci-contre pour calculer les glucides.
                            </p>
                        ) : (
                            <ul className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                                {plate.map((item) => {
                                    const g = parseFloat(String(item.grams).replace(',', '.')) || 0;
                                    const itemCarbs = Math.round(((item.carbsPer100g * g) / 100) * 10) / 10;
                                    return (
                                        <li
                                            key={item.id}
                                            className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2"
                                        >
                                            <div className="min-w-0 flex-1">
                                                <p className="text-sm font-bold text-slate-900 truncate">{item.name}</p>
                                                <p className="text-xs text-slate-500 font-mono-num">
                                                    {item.carbsPer100g}g / 100g → <strong className="text-teal-800">{itemCarbs} g</strong>
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-1.5">
                                                <input
                                                    type="text"
                                                    inputMode="decimal"
                                                    value={item.grams}
                                                    onChange={(e) => changeGrams(item.id, e.target.value)}
                                                    className="w-20 rounded-xl border border-slate-300 bg-white px-2.5 py-1 text-right font-mono-num text-sm font-extrabold"
                                                />
                                                <span className="text-xs font-bold text-slate-500">g</span>
                                                <button
                                                    type="button"
                                                    onClick={() => removeFood(item.id)}
                                                    className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </div>

                    <div className="mt-4 pt-4 border-t border-slate-200 grid grid-cols-2 gap-3">
                        <div className="bg-teal-50 rounded-2xl p-3 border border-teal-200">
                            <span className="text-xs font-bold text-teal-900">Glucides totaux</span>
                            <p className="text-2xl font-extrabold text-teal-900 font-mono-num">{totals.carbs} g</p>
                        </div>
                        <div className="bg-cyan-50 rounded-2xl p-3 border border-cyan-200">
                            <span className="text-xs font-bold text-cyan-900">Dont sucres</span>
                            <p className="text-2xl font-extrabold text-cyan-900 font-mono-num">{totals.sugars} g</p>
                        </div>
                    </div>
                </section>
            </div>

            {/* 4. DÉTAIL DES CALCULS INTERMÉDIAIRES */}
            <section className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <div className="flex items-center gap-2">
                        <Calculator className="w-5 h-5 text-teal-700" />
                        <h2 className="text-base font-extrabold text-slate-900">
                            Détail des paramètres & calculs intermédiaires
                        </h2>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs bg-teal-50 text-teal-800 border border-teal-200 px-3 py-1 rounded-full font-semibold">
                        <Sparkles className="w-3.5 h-3.5" /> Insuline : {selectedInsulin.shortName}
                    </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono-num">
                    <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200">
                        <span className="block text-xs text-slate-500">Ratio actif</span>
                        <strong className="text-xl font-extrabold text-slate-900 mt-1 block">
                            {bolus.ratioUsed} g/U
                        </strong>
                    </div>

                    <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200">
                        <span className="block text-xs text-slate-500">FSI actif</span>
                        <strong className="text-xl font-extrabold text-slate-900 mt-1 block">
                            {bolus.fsiUsed} g/L
                        </strong>
                    </div>

                    <div className="bg-teal-50/80 rounded-2xl p-4 border border-teal-200">
                        <span className="block text-xs text-teal-800">Bolus Repas</span>
                        <strong className="text-xl font-extrabold text-teal-900 mt-1 block">
                            {bolus.mealBolus.toFixed(1)} U
                        </strong>
                    </div>

                    <div className="bg-amber-50/80 rounded-2xl p-4 border border-amber-200">
                        <span className="block text-xs text-amber-800">Correction ({bolus.activityBadge})</span>
                        <strong className="text-xl font-extrabold text-amber-900 mt-1 block">
                            {bolus.correctionBolus >= 0
                                ? `+${bolus.correctionBolus.toFixed(1)}`
                                : bolus.correctionBolus.toFixed(1)}{' '}
                            U
                        </strong>
                    </div>
                </div>
            </section>

            {/* 5. GRAND CADRE SEUL ET ULTRA-CLAIR TOUT EN BAS : BOLUS TOTAL */}
            <section className="bg-white rounded-3xl border-2 border-[#0b726f] p-7 sm:p-9 shadow-xl flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="text-center md:text-left space-y-1.5">
                    <span className="inline-block text-xs font-extrabold uppercase tracking-wider bg-teal-100 text-teal-900 px-3 py-1 rounded-full">
                        Résultat final • Dose recommandée ({selectedInsulin.shortName})
                    </span>
                    <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                        Bolus Total à injecter
                    </h2>
                    <p className="text-xs text-slate-500 font-mono-num">
                        Calcul : ({totals.carbs} g ÷ {bolus.ratioUsed}) + correction ({bolus.correctionBolus >= 0 ? `+${bolus.correctionBolus}` : bolus.correctionBolus} U) • arrondi à 0,5 U
                    </p>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-5">
                    <div className="bg-gradient-to-r from-[#065f5b] via-[#0b726f] to-[#087e8b] text-white px-8 py-4 rounded-2xl shadow-lg text-center">
                        <span className="block text-xs uppercase font-bold tracking-wider text-teal-100">
                            Bolus Total
                        </span>
                        <strong className="text-5xl font-extrabold font-mono-num tracking-tight">
                            {bolus.totalBolus.toFixed(1)} <span className="text-2xl">U</span>
                        </strong>
                    </div>

                    <button
                        type="button"
                        onClick={saveMeal}
                        className="inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold px-6 py-4 rounded-2xl text-sm shadow-md transition cursor-pointer"
                    >
                        <CheckCircle2 className="w-5 h-5" />
                        Enregistrer dans le journal
                    </button>
                </div>
            </section>

            {saved && (
                <p className="text-center text-sm font-extrabold text-emerald-800 bg-emerald-50 border border-emerald-200 py-2.5 rounded-2xl">
                    Bolus enregistré avec succès dans votre journal !
                </p>
            )}
        </div>
    );
}