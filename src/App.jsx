import React, { useState, useEffect } from 'react';
import { Home, Utensils, BookOpen, MapPin, ShieldAlert } from 'lucide-react';
import DashboardHome from './components/DashboardHome';
import AssietteBolus from './components/AssietteBolus';
import JournalExports from './components/JournalExports';
import CartePharmacies from './components/CartePharmacies';
import { defaultProfile } from './utils/bolusCalculator';

export default function App() {
    const [tab, setTab] = useState('accueil');

    const [profile, setProfile] = useState(() => {
        try {
            const saved = localStorage.getItem('glucoassist_profile_v4');
            return saved ? { ...defaultProfile, ...JSON.parse(saved) } : defaultProfile;
        } catch {
            return defaultProfile;
        }
    });

    const [journal, setJournal] = useState(() => {
        try {
            const saved = localStorage.getItem('glucoassist_journal_v4');
            return saved ? JSON.parse(saved) : [];
        } catch {
            return [];
        }
    });

    useEffect(() => {
        localStorage.setItem('glucoassist_profile_v4', JSON.stringify(profile));
    }, [profile]);

    useEffect(() => {
        localStorage.setItem('glucoassist_journal_v4', JSON.stringify(journal));
    }, [journal]);

    function addMeal(entry) {
        setJournal((prev) => [entry, ...prev]);
    }

    function deleteEntry(id) {
        setJournal((prev) => prev.filter((item) => item.id !== id));
    }

    function clearAll() {
        if (window.confirm('Voulez-vous vraiment vider tout le journal ?')) {
            setJournal([]);
        }
    }

    return (
        <div className="min-h-screen flex flex-col">
            <header className="bg-white/90 backdrop-blur-md border-b border-slate-200/80 sticky top-0 z-30">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div onClick={() => setTab('accueil')} className="flex items-center gap-3 cursor-pointer">
                        <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#065f5b] via-[#0b726f] to-[#087e8b] text-white font-display font-extrabold flex items-center justify-center text-lg shadow-sm">
                            GA
                        </div>
                        <div>
                            <span className="font-display font-extrabold text-lg text-slate-900">GlucoAssist</span>
                            <p className="text-xs text-slate-500">Nutrition, Calcul de Bolus & Pharmacies</p>
                        </div>
                    </div>

                    <nav className="flex flex-wrap gap-2 bg-slate-100/90 p-1.5 rounded-2xl border border-slate-200/70">
                        <button
                            type="button"
                            onClick={() => setTab('accueil')}
                            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition cursor-pointer ${tab === 'accueil'
                                    ? 'bg-white text-[#065f5b] shadow-sm'
                                    : 'text-slate-600 hover:text-slate-900'
                                }`}
                        >
                            <Home className="w-4 h-4" /> Accueil & Insulines
                        </button>

                        <button
                            type="button"
                            onClick={() => setTab('assiette')}
                            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition cursor-pointer ${tab === 'assiette'
                                    ? 'bg-gradient-to-r from-[#065f5b] to-[#087e8b] text-white shadow-sm'
                                    : 'text-slate-600 hover:text-slate-900'
                                }`}
                        >
                            <Utensils className="w-4 h-4" /> Assiette & Bolus
                        </button>

                        <button
                            type="button"
                            onClick={() => setTab('journal')}
                            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition cursor-pointer ${tab === 'journal'
                                    ? 'bg-white text-[#065f5b] shadow-sm'
                                    : 'text-slate-600 hover:text-slate-900'
                                }`}
                        >
                            <BookOpen className="w-4 h-4" /> Journal ({journal.length})
                        </button>

                        <button
                            type="button"
                            onClick={() => setTab('pharmacies')}
                            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition cursor-pointer ${tab === 'pharmacies'
                                    ? 'bg-white text-[#065f5b] shadow-sm'
                                    : 'text-slate-600 hover:text-slate-900'
                                }`}
                        >
                            <MapPin className="w-4 h-4" /> Pharmacies
                        </button>
                    </nav>
                </div>
            </header>

            <div className="bg-amber-50/90 border-b border-amber-200/80 px-4 py-2">
                <div className="max-w-7xl mx-auto flex items-center gap-2 text-xs text-amber-950">
                    <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0" />
                    <p>
                        <strong>Information médicale :</strong> Les calculs d’insuline sont fournis à titre indicatif selon votre poids et vos ratios.
                    </p>
                </div>
            </div>

            <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
                {tab === 'accueil' && (
                    <DashboardHome
                        profile={profile}
                        journal={journal}
                        onNavigate={setTab}
                        onSelectInsulin={(insulinKey) => setProfile({ ...profile, insulinKey })}
                    />
                )}

                {tab === 'assiette' && (
                    <AssietteBolus
                        profile={profile}
                        onUpdateProfile={setProfile}
                        onSaveMeal={addMeal}
                    />
                )}

                {tab === 'journal' && (
                    <JournalExports
                        entries={journal}
                        profile={profile}
                        onDeleteEntry={deleteEntry}
                        onClearAll={clearAll}
                    />
                )}

                {tab === 'pharmacies' && <CartePharmacies />}
            </main>
        </div>
    );
}