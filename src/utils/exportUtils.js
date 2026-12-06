import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export function downloadCSV(entries) {
    const header = [
        'Date',
        'Insuline',
        'Glycemie (g/L)',
        'Glucides (g)',
        'Sucres (g)',
        'Ratio',
        'FSI',
        'Bolus Repas (U)',
        'Bolus Total (U)',
        'Aliments',
    ];

    const lines = entries.map((e) => [
        new Date(e.timestamp).toLocaleString('fr-FR'),
        e.insulinName || 'Lispro',
        e.glycemia || '-',
        e.totalCarbs,
        e.totalSugars,
        e.ratioUsed,
        e.fsiUsed,
        e.mealBolus,
        e.totalBolus,
        `"${(e.items || []).map((i) => `${i.name} (${i.grams}g)`).join(' ; ')}"`,
    ]);

    const csv = '\uFEFF' + [header.join(';'), ...lines.map((l) => l.join(';'))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `glucoassist-journal-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
}

export function downloadPDF(entries, profile) {
    const doc = new jsPDF();

    doc.setFillColor(13, 148, 136);
    doc.rect(0, 0, 210, 28, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(17);
    doc.text('GlucoAssist — Bilan Glycémique & Bolus', 14, 13);
    doc.setFontSize(9.5);
    doc.text(
        `Édité le ${new Date().toLocaleDateString('fr-FR')} • Poids : ${profile.weightKg || '-'} kg • Cible : ${profile.cible} g/L`,
        14,
        21
    );

    autoTable(doc, {
        startY: 35,
        head: [['Date', 'Insuline', 'Glycémie', 'Glucides', 'Repas', 'Total Bolus', 'Composition']],
        body: entries.map((e) => [
            new Date(e.timestamp).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }),
            e.insulinName || 'Lispro',
            e.glycemia ? `${e.glycemia} g/L` : '-',
            `${e.totalCarbs} g`,
            `${e.mealBolus} U`,
            `${e.totalBolus} U`,
            (e.items || []).map((i) => `${i.name} (${i.grams}g)`).join(', '),
        ]),
        headStyles: { fillColor: [15, 118, 110] },
        styles: { fontSize: 8.5, cellPadding: 2.5 },
    });

    doc.save(`glucoassist-bilan-${new Date().toISOString().slice(0, 10)}.pdf`);
}