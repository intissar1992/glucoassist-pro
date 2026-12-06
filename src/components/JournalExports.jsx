import React, { useMemo } from 'react';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
    Filler,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import { FileSpreadsheet, FileText, Trash2, TrendingUp } from 'lucide-react';
import { downloadCSV, downloadPDF } from '../utils/exportUtils';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler);

export default function JournalExports({ entries, profile, onDeleteEntry, onClearAll }) {
    const chartData = useMemo(() => {
        const valid = [...entries]
            .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp))
            .filter((e) => e.glycemia !== null);

        return {
            labels: valid.map((e) =>
                new Date(e.timestamp).toLocaleString('fr-FR', {
                    day: '2-digit',
                    month: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit',
                })
            ),
            datasets: [
                {
                    label: 'Glycémie (g/L)',
                    data: valid.map((e) => e.glycemia),
                    borderColor: '#0b726f',
                    backgroundColor: 'rgba(11, 114, 111, 0.14)',
                    tension: 0.35,
                    fill: true,
                    pointRadius: 5,
                    pointBackgroundColor: '#087e8b',
                },
                {
                    label: 'Cible haute (1.40 g/L)',
                    data: valid.map(() => 1.4),
                    borderColor: '#F59E0B',
                    borderDash: [6, 6],
                    pointRadius: 0,
                },
                {
                    label: 'Seuil hypo (0.70 g/L)',
                    data: valid.map(() => 0.7),
                    borderColor: '#EF4444',
                    borderDash: [4, 4],
                    pointRadius: 0,
                },
            ],
        };
    }, [entries]);

    const stats = useMemo(() => {
        if (entries.length === 0) return { avgGly: '-', avgCarbs: 0, totalUnits: 0 };
        const withGly = entries.filter((e) => e.glycemia);
        const avgGly = withGly.length
            ? (withGly.reduce((sum, e) => sum + e.glycemia, 0) / withGly.length).toFixed(2)
            : '-';
        const avgCarbs = Math.round(entries.reduce((sum, e) => sum + e.totalCarbs, 0) / entries.length);
        const totalUnits = entries.reduce((sum, e) => sum + e.totalBolus, 0).toFixed(1);
        return { avgGly, avgCarbs, totalUnits };
    }, [entries]);

    return (
        <div className="space-y-6">
            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="grid grid-cols-3 gap-6">
                    <div>
                        <span className="text-xs font-bold text-slate-500">Glycémie moyenne</span>
                        <p className="text-xl font-extrabold text-[#0b726f] font-mono-num">{stats.avgGly} g/L</p>
                    </div>
                    <div>
                        <span className="text-xs font-bold text-slate-500">Glucides / repas</span>
                        <p className="text-xl font-extrabold text-slate-900 font-mono-num">{stats.avgCarbs} g</p>
                    </div>
                    <div>
                        <span className="text-xs font-bold text-slate-500">Total insuline</span>
                        <p className="text-xl font-extrabold text-[#087e8b] font-mono-num">{stats.totalUnits} U</p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    <button
                        type="button"
                        disabled={entries.length === 0}
                        onClick={() => downloadCSV(entries)}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50 text-sm font-bold text-slate-800 cursor-pointer"
                    >
                        <FileSpreadsheet className="w-4 h-4 text-emerald-700" /> Export CSV
                    </button>
                    <button
                        type="button"
                        disabled={entries.length === 0}
                        onClick={() => downloadPDF(entries, profile)}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#065f5b] to-[#087e8b] hover:opacity-95 disabled:opacity-50 text-sm font-bold text-white cursor-pointer"
                    >
                        <FileText className="w-4 h-4" /> Export PDF Médical
                    </button>
                </div>
            </div>

            <section className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm">
                <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2 mb-4">
                    <TrendingUp className="w-5 h-5 text-teal-700" />
                    Évolution de la glycémie
                </h2>
                {entries.filter((e) => e.glycemia).length < 2 ? (
                    <p className="text-sm text-slate-500 py-10 text-center">
                        Enregistrez au moins 2 bolus avec glycémie pour afficher la courbe.
                    </p>
                ) : (
                    <div className="h-64">
                        <Line
                            data={chartData}
                            options={{
                                responsive: true,
                                maintainAspectRatio: false,
                                scales: { y: { min: 0.4, max: 3.0 } },
                            }}
                        />
                    </div>
                )}
            </section>

            <section className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-extrabold text-slate-900">Historique ({entries.length})</h2>
                    {entries.length > 0 && (
                        <button
                            type="button"
                            onClick={onClearAll}
                            className="text-xs text-rose-600 hover:underline font-bold cursor-pointer"
                        >
                            Tout effacer
                        </button>
                    )}
                </div>

                {entries.length === 0 ? (
                    <p className="text-sm text-slate-500 py-8 text-center">Aucun repas enregistré.</p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-sm">
                            <thead>
                                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                                    <th className="py-2.5 px-3">Date</th>
                                    <th className="py-2.5 px-3">Insuline</th>
                                    <th className="py-2.5 px-3">Glycémie</th>
                                    <th className="py-2.5 px-3">Glucides</th>
                                    <th className="py-2.5 px-3">Bolus Repas</th>
                                    <th className="py-2.5 px-3">Bolus Total</th>
                                    <th className="py-2.5 px-3">Composition</th>
                                    <th className="py-2.5 px-3 text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {entries.map((entry) => (
                                    <tr key={entry.id} className="hover:bg-teal-50/40">
                                        <td className="py-3 px-3 font-mono-num text-xs">
                                            {new Date(entry.timestamp).toLocaleString('fr-FR', {
                                                dateStyle: 'short',
                                                timeStyle: 'short',
                                            })}
                                        </td>
                                        <td className="py-3 px-3 text-xs font-bold text-[#0b726f]">{entry.insulinName}</td>
                                        <td className="py-3 px-3 font-mono-num font-bold">
                                            {entry.glycemia ? `${entry.glycemia} g/L` : '-'}
                                        </td>
                                        <td className="py-3 px-3 font-mono-num font-bold">{entry.totalCarbs} g</td>
                                        <td className="py-3 px-3 font-mono-num text-slate-600">{entry.mealBolus} U</td>
                                        <td className="py-3 px-3">
                                            <span className="bg-teal-100 text-teal-900 font-mono-num font-extrabold px-2.5 py-1 rounded-lg text-xs">
                                                {entry.totalBolus} U
                                            </span>
                                        </td>
                                        <td className="py-3 px-3 text-xs text-slate-600 max-w-xs truncate">
                                            {(entry.items || []).map((i) => `${i.name} (${i.grams}g)`).join(', ')}
                                        </td>
                                        <td className="py-3 px-3 text-right">
                                            <button
                                                type="button"
                                                onClick={() => onDeleteEntry(entry.id)}
                                                className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </div>
    );
}