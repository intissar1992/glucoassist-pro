export const defaultProfile = {
    insulinKey: 'lispro',
    weightKg: 68,
    ratio: 10,
    fsi: 0.50,
    cible: 1.05,
};

export const activities = {
    none: { label: 'Repos (0%)', factor: 1.0, badge: '0%' },
    moderate: { label: 'Marche / Vélo (-15%)', factor: 0.85, badge: '-15%' },
    intense: { label: 'Sport intense (-30%)', factor: 0.70, badge: '-30%' },
};

export function calculateFromWeight(weightKg) {
    const w = Number(weightKg);
    if (!w || w <= 0) {
        return { ratio: 10, fsi: 0.5 };
    }
    const totalDailyDose = w * 0.55;
    const ratio = Math.max(3, Math.round(500 / totalDailyDose));
    const fsi = Math.max(0.10, Number((18 / totalDailyDose).toFixed(2)));
    return { ratio, fsi };
}

export function computeBolus({ totalCarbs, glycemia, cible, ratio, fsi, activityKey, weightKg }) {
    const safeRatio = Number(ratio) > 0 ? Number(ratio) : 10;
    const safeFsi = Number(fsi) > 0 ? Number(fsi) : 0.5;
    const safeCible = Number(cible) > 0 ? Number(cible) : 1.05;
    const gly = parseFloat(String(glycemia).replace(',', '.'));
    const carbs = Number(totalCarbs) || 0;

    const mealBolus = carbs > 0 ? carbs / safeRatio : 0;

    let correctionBolus = 0;
    let alert = null;

    if (!isNaN(gly) && gly > 0) {
        correctionBolus = (gly - safeCible) / safeFsi;

        if (gly < 0.7) {
            alert = {
                type: 'danger',
                message: 'Hypoglycémie (< 0,70 g/L) : resucrez-vous immédiatement (15 g de sucre) avant toute injection.',
            };
        } else if (gly > 2.5) {
            alert = {
                type: 'warning',
                message: 'Hyperglycémie (> 2,50 g/L) : contrôlez vos cétones et hydratez-vous.',
            };
        }
    }

    const activity = activities[activityKey] || activities.none;
    let rawTotal = (mealBolus + correctionBolus) * activity.factor;
    if (rawTotal < 0) rawTotal = 0;

    const totalBolus = Math.round(rawTotal * 2) / 2;

    const w = Number(weightKg);
    if (!alert && w > 0 && totalBolus > w * 0.25) {
        alert = {
            type: 'warning',
            message: `Dose élevée (${totalBolus} U) par rapport au poids (${w} kg). Vérifiez vos glucides et votre ratio.`,
        };
    }

    return {
        ratioUsed: safeRatio,
        fsiUsed: safeFsi,
        mealBolus: Number(mealBolus.toFixed(1)),
        correctionBolus: Number(correctionBolus.toFixed(1)),
        activityBadge: activity.badge,
        totalBolus,
        alert,
    };
}