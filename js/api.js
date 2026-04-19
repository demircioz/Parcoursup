/**
 * api.js — Service d'accès à l'API OpenData Parcoursup
 * Dataset : fr-esr-parcoursup (Opendatasoft v2.1)
 */

const BASE_URL = 'https://data.enseignementsup-recherche.gouv.fr/api/explore/v2.1/catalog/datasets/fr-esr-parcoursup/records';

const HISTORY_DATASETS = {
    2020: 'https://data.enseignementsup-recherche.gouv.fr/api/explore/v2.1/catalog/datasets/fr-esr-parcoursup_2020/records',
    2021: 'https://data.enseignementsup-recherche.gouv.fr/api/explore/v2.1/catalog/datasets/fr-esr-parcoursup_2021/records',
    2022: 'https://data.enseignementsup-recherche.gouv.fr/api/explore/v2.1/catalog/datasets/fr-esr-parcoursup_2022/records',
    2023: 'https://data.enseignementsup-recherche.gouv.fr/api/explore/v2.1/catalog/datasets/fr-esr-parcoursup_2023/records',
    2024: 'https://data.enseignementsup-recherche.gouv.fr/api/explore/v2.1/catalog/datasets/fr-esr-parcoursup_2024/records',
};

export function normalizeFormation(raw) {
    const s = (raw.select_form || '').toLowerCase();
    const selectivite = s.includes('très') ? 'très sélective'
        : s.includes('sélective') || s.includes('selective') ? 'sélective'
        : 'non sélective';

    return {
        // Identifiants
        id:             raw.cod_aff_form,
        cod_uai:        raw.cod_uai,
        etablissementId: raw.cod_uai,

        // Libellés
        filiere:        raw.lib_for_voe_ins || '—',
        fili:           raw.fili || null,               // "BUT", "CPGE", "Licence"…
        specialite:     raw.fil_lib_voe_acc || null,    // "Informatique", "MPSI"…
        etablissement:  raw.g_ea_lib_vx || '—',
        ville:          raw.ville_etab || '—',
        departement:    raw.dep_lib || '—',
        dep:            raw.dep || '—',
        region:         raw.region_etab_aff || '—',
        academie:       raw.acad_mies || '—',
        typeEtab:       raw.contrat_etab || null,       // "Public" / "Privé"
        lienParcoursup: raw.lien_form_psup || null,
        coordonnees:    raw.g_olocalisation_des_formations || null,  // {lon, lat}
        annee:          raw.session || null,
        selectivite,

        // Capacité & voeux
        capacite:       raw.capa_fin || 0,
        nbVoeux:        raw.nb_voe_pp || 0,
        nbVoeuxTotal:   raw.voe_tot || 0,

        // Admissions — résumé
        // Note : avant 2022, les taux d'accès s'appelaient taux_adm_psup(_gen/_techno/_pro)
        admission: {
            nbAdmis:            raw.acc_pp || 0,
            nbPropositions:     raw.prop_tot || 0,
            rangDernierAppele:  raw.ran_grp1 || null,
            txAcces:            raw.taux_acces_ens ?? raw.taux_adm_psup ?? null,
            txAccesGen:         raw.part_acces_gen ?? raw.taux_adm_psup_gen ?? null,
            txAccesTec:         raw.part_acces_tec ?? raw.taux_adm_psup_techno ?? null,
            txAccesPro:         raw.part_acces_pro ?? raw.taux_adm_psup_pro ?? null,
            pctFilles:          raw.pct_f || null,
            nbClasses:          raw.nb_cla_pp || 0,
        },

        // Phase principale — détail par bac
        ppParBac: {
            bg: { voeux: raw.nb_voe_pp_bg || 0, classes: raw.nb_cla_pp_bg || 0, propositions: raw.prop_tot_bg || 0, admis: raw.acc_bg || 0 },
            bt: { voeux: raw.nb_voe_pp_bt || 0, classes: raw.nb_cla_pp_bt || 0, propositions: raw.prop_tot_bt || 0, admis: raw.acc_bt || 0 },
            bp: { voeux: raw.nb_voe_pp_bp || 0, classes: raw.nb_cla_pp_bp || 0, propositions: raw.prop_tot_bp || 0, admis: raw.acc_bp || 0 },
            at: { voeux: raw.nb_voe_pp_at || 0, classes: raw.nb_cla_pp_at || 0, propositions: raw.prop_tot_at || 0, admis: raw.acc_at || 0 },
        },

        // Phase complémentaire
        phaseComplementaire: {
            nbAdmis:    raw.acc_pc || 0,
            nbVoeux:    raw.nb_voe_pc || 0,
            nbClasses:  raw.nb_cla_pc || 0,
            voeuxBg:    raw.nb_voe_pc_bg || 0,
            voeuxBt:    raw.nb_voe_pc_bt || 0,
            voeuxBp:    raw.nb_voe_pc_bp || 0,
            voeuxAt:    raw.nb_voe_pc_at || 0,
        },

        // Vitesse de remplissage (% capacité remplie à chaque étape)
        vitesse: {
            pctDebut:   raw.pct_acc_debutpp || null,    // début phase principale
            pctBac:     raw.pct_acc_datebac || null,    // date du bac
            pctFin:     raw.pct_acc_finpp   || null,    // fin phase principale
        },

        // Profil des admis
        admisNeoBac:        raw.acc_neobac || 0,
        pctNeoBac:          raw.pct_neobac || null,
        profilBacGeneral:   { nb: raw.nb_voe_pp_bg || 0, nbAdmis: raw.acc_bg || 0, pct: raw.pct_bg || null },
        profilBacTechno:    { nb: raw.nb_voe_pp_bt || 0, nbAdmis: raw.acc_bt || 0, pct: raw.pct_bt || null },
        profilBacPro:       { nb: raw.nb_voe_pp_bp || 0, nbAdmis: raw.acc_bp || 0, pct: raw.pct_bp || null },
        profilBacAutre:     { nb: raw.nb_voe_pp_at || 0, nbAdmis: raw.acc_at || 0, pct: raw.pct_at || null },

        // Mentions au bac des admis
        mentions: {
            sansMention:            raw.pct_sansmention || null,
            assezBien:              raw.pct_ab || null,
            bien:                   raw.pct_b  || null,
            tresBien:               raw.pct_tb || null,
            tresBienFelicitations:  raw.pct_tbf || null,
        },
        moyenneBac: (() => {
            const p  = raw.pct_sansmention || 0;
            const ab = raw.pct_ab || 0;
            const b  = raw.pct_b  || 0;
            const tb = raw.pct_tb || 0;
            const tbf = raw.pct_tbf || 0;
            const total = p + ab + b + tb + tbf;
            if (total < 50) return null;
            return Math.round(10 * (p*11 + ab*13 + b*15 + tb*17 + tbf*19) / 100) / 10;
        })(),

        // Géographie
        geo: {
            pctMemeAcad:    raw.pct_aca_orig     || null,
            pctMemeRegion:  raw.pct_aca_orig_idf || null,  // IDF = Paris/Créteil/Versailles réunies
        },

        _raw: raw,
    };
}

async function fetchJson(params) {
    const url = `${BASE_URL}?${new URLSearchParams(params).toString()}`;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Erreur HTTP ${response.status}: ${response.statusText}`);
    return response.json();
}

export const apiService = {

    async searchFormations(keyword, limit = 20, offset = 0) {
        try {
            const words = keyword.trim().split(/\s+/).filter(Boolean);
            const where = words.map(w => {
                const s = w.replace(/'/g, "''").toLowerCase();
                return `(lib_for_voe_ins like '%${s}%' OR fil_lib_voe_acc like '%${s}%' OR fili like '%${s}%' OR g_ea_lib_vx like '%${s}%' OR ville_etab like '%${s}%')`;
            }).join(' AND ');
            const data = await fetchJson({ where, limit, offset, order_by: 'session DESC' });
            return {
                results: (data.results || []).map(normalizeFormation),
                total:   data.total_count || 0,
            };
        } catch (e) {
            console.error('searchFormations:', e);
            return { results: [], total: 0 };
        }
    },

    async getFormationDetails(formationId) {
        try {
            const data = await fetchJson({ where: `cod_aff_form=${formationId}`, limit: 1 });
            const results = data.results || [];
            return results.length > 0 ? normalizeFormation(results[0]) : null;
        } catch (e) {
            console.error('getFormationDetails:', e);
            return null;
        }
    },

    async getFormationHistory(formation) {
        if (!formation.id || !formation.cod_uai) return [];
        try {
            // cod_aff_form est l'identifiant de la formation, stable cross-year
            const where = `cod_aff_form=${formation.id}`;

            // Interroger tous les datasets historiques en parallèle + l'année courante
            const allUrls = [...Object.values(HISTORY_DATASETS), BASE_URL];
            const requests = allUrls.map(url =>
                fetch(`${url}?${new URLSearchParams({ where, limit: 1 })}`)
                    .then(r => r.ok ? r.json() : { results: [] })
                    .then(d => (d.results || []).map(normalizeFormation))
                    .catch(() => [])
            );

            const allResults = await Promise.all(requests);
            const records = allResults.flat();

            // Dédoublonner par année et trier chronologiquement
            const seen = new Set();
            return records
                .filter(r => {
                    if (!r.annee || seen.has(r.annee)) return false;
                    seen.add(r.annee);
                    return true;
                })
                .sort((a, b) => a.annee - b.annee);
        } catch (e) {
            console.error('getFormationHistory:', e);
            return [];
        }
    },

    estimateChances(formation, serieBac, moyenne) {
        const txAcces = serieBac === 'general' ? (formation.admission.txAccesGen ?? formation.admission.txAcces)
            : serieBac === 'techno'             ? (formation.admission.txAccesTec ?? formation.admission.txAcces)
            :                                     (formation.admission.txAccesPro ?? formation.admission.txAcces);

        if (txAcces == null) return { pct: null, label: 'Données insuffisantes', color: '#aaa' };

        let coef = moyenne >= 16 ? 1.5 : moyenne >= 14 ? 1.2 : moyenne >= 12 ? 1.0 : moyenne >= 10 ? 0.7 : 0.3;
        const pct = Math.min(100, Math.round(txAcces * coef));

        let label, color;
        if (pct >= 70)      { label = 'Bonnes chances';    color = '#2ecc71'; }
        else if (pct >= 40) { label = 'Chances moyennes';  color = '#f39c12'; }
        else                { label = 'Faibles chances';   color = '#e74c3c'; }

        return { pct, label, color };
    }
};
