import React, { useState, useEffect } from 'react';
import { Utensils, MapPin, BookOpen, Scale, Activity, ArrowRight, Sparkles, Pill } from 'lucide-react';
import { insulinCatalog, getInsulinInfo } from '../services/openFdaApi';

export default function DashboardHome({ profile, journal, onNavigate, onSelectInsulin }) {
    const [selectedDrug, setSelectedDrug] = useState(profile.insulinKey || 'lispro');
    const [drugData, setDrugData] = useState(null);
    const [loadingDrug, setLoadingDrug] = useState(false);

    useEffect(() => {
        let active = true;
        setLoadingDrug(true);
        getInsulinInfo(selectedDrug).then((info) => {
            if (active) {
                setDrugData(info);
                setLoadingDrug(false);
            }
        });
        return () => {
            active = false;
        };
    }, [selectedDrug]);

    const withGly = journal.filter((e) => e.glycemia);
    const avgGly = withGly.length
        ? (withGly.reduce((s, e) => s + e.glycemia, 0) / withGly.length).toFixed(2)
        : '1.13';
    const lastMeal = journal[0] || null;
    const activeInsulin = insulinCatalog.find((i) => i.key === profile.insulinKey) || insulinCatalog[0];

    return (
        <div className="space-y-7">
            {/* Bannière Hero Vert Émeraude profond -> Bleu Lagon comme ta capture */}
            <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#065f5b] via-[#0b726f] to-[#087e8b] text-white p-7 sm:p-10 shadow-xl">
                <div className="max-w-3xl space-y-4">
                    <span className="inline-flex items-center gap-1.5 bg-white/15 backdrop-blur-sm px-3.5 py-1 rounded-full text-xs font-bold tracking-wide text-teal-50">
                        <Sparkles className="w-3.5 h-3.5 text-amber-300" /> Assistant Diabète Connecté • 5 APIs Open Data
                    </span>
                    <h1 className="text-3xl sm:text-4xl font-extrabold leading-tight">
                        Gérez vos repas, vos bolus et vos pharmacies en un clin d’œil.
                    </h1>
                    <p className="text-teal-50/90 text-sm sm:text-base leading-relaxed">
                        Calculez vos unités d’insuline selon votre poids ({profile.weightKg || 68} kg), vos ratios et vos
                        aliments issus des bases officielles Ciqual ANSES et Open Food Facts.
                    </p>
                    <div className="pt-2 flex flex-wrap gap-3">
                        <button
                            type="button"
                            onClick={() => onNavigate('assiette')}
                            className="inline-flex items-center gap-2 bg-white text-[#065f5b] hover:bg-teal-50 font-extrabold px-5 py-3 rounded-xl text-sm shadow-md transition cursor-pointer"
                        >
                            <Utensils className="w-4 h-4 text-[#0d9488]" /> Calculer un bolus maintenant
                            <ArrowRight className="w-4 h-4" />
                        </button>
                        <button
                            type="button"
                            onClick={() => onNavigate('pharmacies')}
                            className="inline-flex items-center gap-2 bg-[#044744]/80 hover:bg-[#044744] border border-white/20 text-white font-bold px-5 py-3 rounded-xl text-sm transition cursor-pointer"
                        >
                            <MapPin className="w-4 h-4 text-emerald-300" /> Trouver une pharmacie
                        </button>
                    </div>
                </div>
            </section>

            {/* 4 Cartes Indicateurs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
                    <div className="flex items-center justify-between text-slate-500 mb-2">
                        <span className="text-xs font-bold uppercase tracking-wide">Profil Poids</span>
                        <Scale className="w-4 h-4 text-teal-600" />
                    </div>
                    <p className="text-2xl font-extrabold text-slate-900 font-mono-num">{profile.weightKg || 68} kg</p>
                    <p className="text-xs text-teal-700 font-semibold mt-1">
                        Ratio : 1 U / {profile.ratio} g • FSI {profile.fsi}
                    </p>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
                    <div className="flex items-center justify-between text-slate-500 mb-2">
                        <span className="text-xs font-bold uppercase tracking-wide">Glycémie Moyenne</span>
                        <Activity className="w-4 h-4 text-cyan-600" />
                    </div>
                    <p className="text-2xl font-extrabold text-[#0b726f] font-mono-num">{avgGly} g/L</p>
                    <p className="text-xs text-slate-500 mt-1">Cible fixée : {profile.cible} g/L</p>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
                    <div className="flex items-center justify-between text-slate-500 mb-2">
                        <span className="text-xs font-bold uppercase tracking-wide">Repas Enregistrés</span>
                        <BookOpen className="w-4 h-4 text-emerald-600" />
                    </div>
                    <p className="text-2xl font-extrabold text-slate-900 font-mono-num">{journal.length}</p>
                    <p className="text-xs text-slate-500 mt-1">Export PDF & CSV prêt</p>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
                    <div className="flex items-center justify-between text-slate-500 mb-2">
                        <span className="text-xs font-bold uppercase tracking-wide">Dernier Bolus</span>
                        <Pill className="w-4 h-4 text-amber-500" />
                    </div>
                    <p className="text-2xl font-extrabold text-slate-900 font-mono-num">
                        {lastMeal ? `${lastMeal.totalBolus} U` : '—'}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                        {lastMeal ? `${lastMeal.totalCarbs} g glucides (${activeInsulin.shortName})` : 'Aucun repas saisi'}
                    </p>
                </div>
            </div>

            {/* Fiches Pharmacologiques OpenFDA */}
            <section className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                    <div>
                        <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
                            <Pill className="w-5 h-5 text-teal-700" />
                            Base Médicaments Insulines (API OpenFDA)
                        </h2>
                        <p className="text-xs text-slate-500">
                            Sélectionnez votre insuline pour consulter sa pharmacocinétique officielle et la définir par défaut.
                        </p>
                    </div>
                    <span className="text-xs font-mono-num bg-teal-50 text-teal-800 border border-teal-200 px-3 py-1 rounded-full font-bold">
                        api.fda.gov
                    </span>
                </div>

                <div className="flex flex-wrap gap-2 mb-5">
                    {insulinCatalog.map((ins) => (
                        <button
                            key={ins.key}
                            type="button"
                            onClick={() => {
                                setSelectedDrug(ins.key);
                                onSelectInsulin(ins.key);
                            }}
                            className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${selectedDrug === ins.key
                                ? 'bg-gradient-to-r from-[#065f5b] to-[#087e8b] text-white shadow'
                                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                }`}
                        >
                            {ins.shortName}
                        </button>
                    ))}
                </div>

                {loadingDrug || !drugData ? (
                    <p className="text-sm text-slate-500 py-8 text-center">Interrogation de la base FDA...</p>
                ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                        <div className="lg:col-span-5 bg-gradient-to-br from-teal-50/70 to-cyan-50/70 p-5 rounded-2xl border border-teal-100 space-y-3">
                            <div className="flex items-center justify-between">
                                <h3 className="font-extrabold text-slate-900">{drugData.title}</h3>
                                <span className="text-xs bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full font-bold">
                                    {drugData.type}
                                </span>
                            </div>
                            <div className="grid grid-cols-3 gap-2 text-center bg-white p-3 rounded-xl border border-slate-200 font-mono-num">
                                <div>
                                    <span className="block text-[11px] text-slate-500">Début</span>
                                    <strong className="text-xs text-teal-900">{drugData.onset}</strong>
                                </div>
                                <div>
                                    <span className="block text-[11px] text-slate-500">Pic</span>
                                    <strong className="text-xs text-teal-900">{drugData.peak}</strong>
                                </div>
                                <div>
                                    <span className="block text-[11px] text-slate-500">Durée</span>
                                    <strong className="text-xs text-teal-900">{drugData.duration}</strong>
                                </div>
                            </div>
                        </div>

                        <div className="lg:col-span-7 text-xs text-slate-600 space-y-2.5 leading-relaxed bg-slate-50 p-5 rounded-2xl border border-slate-200">
                            <p>
                                <strong className="text-slate-900">Indication officielle (FDA) :</strong> {drugData.indication}
                            </p>
                            <p>
                                <strong className="text-slate-900">Administration :</strong> {drugData.administration}
                            </p>
                        </div>
                    </div>
                )}
            </section>
        </div>
    );
}