import React, { useState } from 'react';
import '../styles/GlucoAssist.css';

const QUICK_FOODS = [
    { id: 'baguette', name: 'Pain baguette (50g)', carbs: 28.0 },
    { id: 'riz', name: 'Riz blanc cuit (100g)', carbs: 28.2 },
    { id: 'pates', name: 'Pâtes cuites (100g)', carbs: 25.0 },
    { id: 'pomme', name: 'Pomme moyenne', carbs: 11.6 },
];

export default function GlucoAssist() {
    // Paramètres cliniques utilisateur
    const [ratio, setRatio] = useState(10);
    const [fsi, setFsi] = useState(0.36);
    const [glycemie, setGlycemie] = useState(1.35);
    const [cible] = useState(1.10);

    // Recherche & Scanner
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedBase, setSelectedBase] = useState('all');
    const [isScannerOpen, setIsScannerOpen] = useState(false);
    const [searchResults, setSearchResults] = useState([]);

    // Repas en cours
    const [mealItems, setMealItems] = useState([
        { id: 'riz', name: 'Riz blanc cuit (100g)', carbs: 28.2 },
        { id: 'pomme', name: 'Pomme moyenne', carbs: 11.6 },
    ]);

    // Calculs automatiques (Glucides + Bolus)
    const totalCarbs = mealItems.reduce((sum, item) => sum + item.carbs, 0);
    const mealBolus = ratio > 0 ? totalCarbs / ratio : 0;
    const correctionBolus = glycemie > cible && fsi > 0 ? (glycemie - cible) / fsi : 0;
    const totalBolus = (mealBolus + correctionBolus).toFixed(1);

    const handleAddFood = (food) => {
        setMealItems((prev) => [...prev, { ...food, uid: Date.now() + Math.random() }]);
    };

    const handleRemoveFood = (uid) => {
        setMealItems((prev) => prev.filter((item) => item.uid !== uid));
    };

    const handleSearch = (e) => {
        e.preventDefault();
        if (!searchQuery.trim()) return;
        // Simulation de résultat (à relier à ton nutritionApi.js)
        setSearchResults([
            {
                id: 'api-1',
                name: `${searchQuery} (${selectedBase === 'ciqual' ? 'Ciqual' : 'Open Food Facts'})`,
                carbs: 18.5,
            },
        ]);
    };

    const handleOpenScanner = () => {
        setIsScannerOpen((prev) => !prev);
    };

    return (
        <div className="gluco-container">
            {/* SECTION 1 : PARAMÈTRES CLINIQUES */}
            <section className="gluco-card">
                <div className="clinical-banner">
                    Règle clinique des 500 (glucides) et 1800 (sensibilité à l’insuline).
                </div>

                <div className="params-grid">
                    <div className="input-group">
                        <label htmlFor="ratio-input">Ratio (1 U pour X g)</label>
                        <input
                            id="ratio-input"
                            type="number"
                            step="1"
                            className="input-field"
                            value={ratio}
                            onChange={(e) => setRatio(Number(e.target.value))}
                        />
                    </div>

                    <div className="input-group">
                        <label htmlFor="fsi-input">FSI (g/L par 1 U)</label>
                        <input
                            id="fsi-input"
                            type="number"
                            step="0.01"
                            className="input-field"
                            value={fsi}
                            onChange={(e) => setFsi(Number(e.target.value))}
                        />
                    </div>

                    <div className="input-group">
                        <label htmlFor="glycemie-input">Glycémie actuelle (g/L)</label>
                        <input
                            id="glycemie-input"
                            type="number"
                            step="0.01"
                            className="input-field input-field--highlight"
                            value={glycemie}
                            onChange={(e) => setGlycemie(Number(e.target.value))}
                        />
                    </div>
                </div>
            </section>

            {/* SECTION 2 : RECHERCHE D'ALIMENTS & MON REPAS */}
            <div className="workspace-grid">
                {/* Colonne Gauche : Recherche & Scan */}
                <section className="gluco-card">
                    <h2 className="section-title">
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <circle cx="11" cy="11" r="8" />
                            <line x1="21" y1="21" x2="16.65" y2="16.65" />
                        </svg>
                        Chercher un aliment (Open Food Facts & Ciqual)
                    </h2>

                    {/* Raccourcis aliments */}
                    <div className="quick-foods">
                        {QUICK_FOODS.map((food) => (
                            <button
                                key={food.id}
                                type="button"
                                className="badge-food"
                                onClick={() => handleAddFood(food)}
                            >
                                + {food.name.split(' (')[0]}
                            </button>
                        ))}
                    </div>

                    {/* Barre de recherche avec bouton Scan */}
                    <form className="search-form" onSubmit={handleSearch}>
                        <div className="search-input-wrapper">
                            <input
                                type="text"
                                className="input-field"
                                placeholder="Tapez un aliment (ex: banane, pain...)"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                        </div>

                        <button
                            type="button"
                            className="btn-scan"
                            onClick={handleOpenScanner}
                            title="Scanner un code-barres produit"
                            aria-label="Scanner un code-barres"
                        >
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M3 7V5a2 2 0 0 1 2-2h2" />
                                <path d="M17 3h2a2 2 0 0 1 2 2v2" />
                                <path d="M21 17v2a2 2 0 0 1-2 2h-2" />
                                <path d="M7 21H5a2 2 0 0 1-2-2v-2" />
                                <line x1="7" y1="8" x2="7" y2="16" />
                                <line x1="10" y1="8" x2="10" y2="16" />
                                <line x1="14" y1="8" x2="14" y2="16" />
                                <line x1="17" y1="8" x2="17" y2="16" />
                            </svg>
                            <span>Scanner</span>
                        </button>

                        <select
                            className="select-base"
                            value={selectedBase}
                            onChange={(e) => setSelectedBase(e.target.value)}
                            aria-label="Base de données nutritionnelles"
                        >
                            <option value="all">Toutes bases</option>
                            <option value="off">Open Food Facts</option>
                            <option value="ciqual">Ciqual</option>
                        </select>

                        <button type="submit" className="btn-primary">
                            Chercher
                        </button>
                    </form>

                    {/* Zone caméra si scanner activé */}
                    {isScannerOpen && (
                        <div className="clinical-banner" style={{ marginTop: '16px', textAlign: 'center' }}>
                            <strong>Caméra prête :</strong> placez le code-barres EAN devant l'objectif pour interroger Open Food Facts.
                        </div>
                    )}

                    {/* Résultats de recherche */}
                    {searchResults.length > 0 && (
                        <div className="meal-list" style={{ marginTop: '16px' }}>
                            {searchResults.map((item) => (
                                <div key={item.id} className="meal-item">
                                    <div>
                                        <div className="meal-item-name">{item.name}</div>
                                        <div className="meal-item-carbs">{item.carbs} g de glucides / 100g</div>
                                    </div>
                                    <button
                                        type="button"
                                        className="badge-food"
                                        onClick={() => handleAddFood(item)}
                                    >
                                        + Ajouter
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                {/* Colonne Droite : Mon Repas & Résultat Bolus */}
                <section className="gluco-card">
                    <h2 className="section-title">
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2" />
                            <path d="M7 2v20" />
                            <path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7" />
                        </svg>
                        Mon repas
                    </h2>

                    <div className="meal-list">
                        {mealItems.length === 0 ? (
                            <p className="meal-item-carbs">Aucun aliment sélectionné.</p>
                        ) : (
                            mealItems.map((item, index) => (
                                <div key={item.uid || index} className="meal-item">
                                    <div>
                                        <div className="meal-item-name">{item.name}</div>
                                        <div className="meal-item-carbs">{item.carbs.toFixed(1)} g glucides</div>
                                    </div>
                                    <button
                                        type="button"
                                        className="btn-remove"
                                        onClick={() => handleRemoveFood(item.uid)}
                                        aria-label={`Retirer ${item.name}`}
                                    >
                                        ✕
                                    </button>
                                </div>
                            ))
                        )}
                    </div>

                    <div className="summary-box">
                        <div>
                            <div className="summary-label">Total Glucides</div>
                            <div className="summary-value">{totalCarbs.toFixed(1)} g</div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                            <div className="summary-label">Bolus estimé</div>
                            <div className="summary-value" style={{ color: 'var(--color-primary)' }}>
                                {totalBolus} U
                            </div>
                        </div>
                    </div>
                </section>
            </div>
        </div>
    );
}