/**
 * SynthesisEngine - Das "klinische Gehirn" des CDSE
 *
 * Verknüpft alle gesammelten Daten (ELDiB, Screening, Anamnese, ABC-Analyse)
 * und generiert:
 * - Kind-Profil mit Zusammenfassung
 * - Klinische Hypothesen mit Konfidenzwerten
 * - Bedürfnisanalyse
 * - Interventionsvorschläge & Situations-Rezepte
 * - ELDiB-basierte Lernziele
 * - Warnsignale & Notfallplan
 * - Empfehlungen für weitere Abklärung
 */

const SynthesisEngine = {

    synthesize: function(data) {
        return {
            kind: this.analyzeKind(data),
            entwicklung: this.analyzeELDiB(data),
            hypothesen: this.generateHypothesen(data),
            beduerfnisse: this.analyzeBedürfnisse(data),
            interventionen: this.generateInterventionen(data),
            lernziele: this.generateLernziele(data),
            warnsignale: this.generateWarnsignale(data),
            empfehlungen: this.generateEmpfehlungen(data),
            screeningAmpeln: this.evaluateScreening(data)
        };
    },

    // =========================================
    // 1. KIND-PROFIL
    // =========================================
    analyzeKind: function(data) {
        const name = data.stammdaten?.name || 'Kind';
        const alter = data.stammdaten?.alter || '?';
        const klasse = data.stammdaten?.klasse || '';

        // Stärken aus Ressourcen und ELDiB
        const staerken = [];
        const ressourcen = data.screening?.ressourcen?.kind_ressourcen || [];
        const ressourcenLabels = {
            intelligent: 'Gute kognitive Fähigkeiten',
            kreativ: 'Kreativität', humor: 'Humor',
            sportlich: 'Sportliche Fähigkeiten', musikalisch: 'Musikalische Begabung',
            hilfsbereit: 'Hilfsbereitschaft', empathisch: 'Einfühlungsvermögen',
            neugierig: 'Neugier/Wissbegier', bindungsfaehig: 'Gute Bindungsfähigkeit'
        };
        ressourcen.forEach(r => { if (ressourcenLabels[r]) staerken.push(ressourcenLabels[r]); });

        // Stärksten ELDiB-Bereich als Stärke
        const eldibStufen = this.getELDiBStufen(data);
        const maxBereich = Object.entries(eldibStufen).reduce((a, b) => b[1] > a[1] ? b : a, ['', 0]);
        if (maxBereich[0]) {
            const bereichNamen = { verhalten: 'Verhalten', kommunikation: 'Kommunikation', sozialisation: 'Sozialisation', kognition: 'Kognition' };
            staerken.push(`Stärkster Entwicklungsbereich: ${bereichNamen[maxBereich[0]]} (Stufe ${maxBereich[1]})`);
        }

        // Herausforderungen
        const herausforderungen = [];
        const hauptproblem = data.screening?.aktuelle_symptomatik?.hauptproblem;
        const problemLabels = {
            verhalten_extern: 'Externalisierendes Verhalten (Aggression, Wutanfälle)',
            verhalten_intern: 'Internalisierendes Verhalten (Rückzug, Ängste)',
            aufmerksamkeit: 'Aufmerksamkeits- und Konzentrationsprobleme',
            sozial: 'Schwierigkeiten im sozialen Umgang',
            lernen: 'Schulische Schwierigkeiten',
            entwicklung: 'Entwicklungsverzögerung'
        };
        if (hauptproblem && problemLabels[hauptproblem]) {
            herausforderungen.push(problemLabels[hauptproblem]);
        }

        // Schwächsten ELDiB-Bereich als Herausforderung
        const minBereich = Object.entries(eldibStufen).reduce((a, b) => b[1] < a[1] ? b : a, ['', 6]);
        if (minBereich[0] && minBereich[1] <= 2) {
            const bereichNamen = { verhalten: 'Verhaltenssteuerung', kommunikation: 'Kommunikation', sozialisation: 'Soziale Kompetenzen', kognition: 'Kognitive Entwicklung' };
            herausforderungen.push(`Entwicklungsbedarf: ${bereichNamen[minBereich[0]]} (Stufe ${minBereich[1]})`);
        }

        // ELDiB Profil-Zusammenfassung
        const durchschnittsstufe = Object.values(eldibStufen).length > 0
            ? (Object.values(eldibStufen).reduce((a, b) => a + b, 0) / Object.values(eldibStufen).length).toFixed(1)
            : '-';

        const allItems = this.getAllELDiBItems(data);
        const bereichNamen = { verhalten: 'Verhalten', kommunikation: 'Kommunikation', sozialisation: 'Sozialisation', kognition: 'Kognition' };

        const eldibProfil = {
            durchschnittsstufe,
            staerksterBereich: maxBereich[0] ? bereichNamen[maxBereich[0]] : '-',
            schwachsterBereich: minBereich[0] ? bereichNamen[minBereich[0]] : '-',
            ressourcenAnzahl: allItems.filter(i => i.status === 'erreicht').length,
            inArbeitAnzahl: allItems.filter(i => i.status === 'in_arbeit').length
        };

        // Zusammenfassung generieren
        const zusammenfassung = `${name} ist ${alter} Jahre alt${klasse ? ` und besucht die ${klasse}` : ''}. ` +
            (hauptproblem ? `Vorgestellt wird ${name} aufgrund von: ${problemLabels[hauptproblem] || hauptproblem}. ` : '') +
            `Der durchschnittliche Entwicklungsstand liegt bei Stufe ${durchschnittsstufe}. ` +
            (staerken.length > 0 ? `Zu den Stärken gehören: ${staerken.slice(0, 3).join(', ')}. ` : '');

        return { zusammenfassung, staerken, herausforderungen, eldibProfil };
    },

    // =========================================
    // 2. ELDiB-ANALYSE
    // =========================================
    analyzeELDiB: function(data) {
        const allItems = this.getAllELDiBItems(data);
        const ressourcen = allItems.filter(i => i.status === 'erreicht');
        const defizite = allItems.filter(i => i.status === 'nicht_erreicht');
        const inArbeit = allItems.filter(i => i.status === 'in_arbeit');

        const interpretation = [];
        const eldibStufen = this.getELDiBStufen(data);

        Object.entries(eldibStufen).forEach(([bereich, stufe]) => {
            const bereichNamen = { verhalten: 'Verhalten', kommunikation: 'Kommunikation', sozialisation: 'Sozialisation', kognition: 'Kognition' };
            const name = bereichNamen[bereich] || bereich;

            if (stufe <= 1) {
                interpretation.push(`${name}: Stufe ${stufe} - Grundlegende Entwicklungsaufgaben stehen an. Fokus auf basale Kompetenzen.`);
            } else if (stufe <= 2) {
                interpretation.push(`${name}: Stufe ${stufe} - Kind reagiert auf die Umwelt, braucht noch viel Unterstützung für Routinen und Gruppenaktivitäten.`);
            } else if (stufe <= 3) {
                interpretation.push(`${name}: Stufe ${stufe} - Kind kann in Gruppen teilnehmen, arbeitet an Selbststeuerung und sozialen Kompetenzen.`);
            } else if (stufe <= 4) {
                interpretation.push(`${name}: Stufe ${stufe} - Gute Selbststeuerung, kann zum Gruppenerleben beitragen.`);
            } else {
                interpretation.push(`${name}: Stufe ${stufe} - Altersgemäße Entwicklung, kann Fähigkeiten in neuen Situationen anwenden.`);
            }
        });

        // Diskrepanzanalyse
        const stufen = Object.values(eldibStufen);
        if (stufen.length >= 2) {
            const max = Math.max(...stufen);
            const min = Math.min(...stufen);
            if (max - min >= 2) {
                interpretation.push(`HINWEIS: Deutliche Diskrepanz zwischen Entwicklungsbereichen (Stufe ${min} bis ${max}). Dies deutet auf ein ungleiches Entwicklungsprofil hin.`);
            }
        }

        return { interpretation, ressourcen, defizite, inArbeit };
    },

    // =========================================
    // 3. HYPOTHESEN
    // =========================================
    generateHypothesen: function(data) {
        if (typeof HYPOTHESIS_RULES === 'undefined') return [];

        const hypothesen = [];
        HYPOTHESIS_RULES.forEach(rule => {
            const result = rule.bedingungen(data);
            if (result.konfidenz > 10) {
                hypothesen.push({
                    id: rule.id,
                    name: rule.name,
                    konfidenz: result.konfidenz,
                    evidenz: result.evidenz,
                    gegenEvidenz: result.gegenEvidenz,
                    empfehlung: result.empfehlung
                });
            }
        });

        // Sort by confidence, highest first
        hypothesen.sort((a, b) => b.konfidenz - a.konfidenz);
        return hypothesen;
    },

    // =========================================
    // 4. BEDÜRFNISSE
    // =========================================
    analyzeBedürfnisse: function(data) {
        if (typeof BEDUERFNIS_REGELN === 'undefined') return [];

        const beduerfnisse = [];
        BEDUERFNIS_REGELN.forEach(regel => {
            const result = regel.check(data);
            if (result) {
                beduerfnisse.push({
                    beduerfnis: regel.beduerfnis,
                    icon: regel.icon,
                    ...result
                });
            }
        });

        // Sort: HOCH first
        beduerfnisse.sort((a, b) => {
            const prio = { 'HOCH': 0, 'MITTEL': 1, 'NIEDRIG': 2 };
            return (prio[a.wichtigkeit] || 2) - (prio[b.wichtigkeit] || 2);
        });

        return beduerfnisse;
    },

    // =========================================
    // 5. INTERVENTIONEN
    // =========================================
    generateInterventionen: function(data) {
        if (typeof INTERVENTIONS_TEMPLATES === 'undefined') return { allgemein: [], situationen: [], ichZiele: [] };

        const hauptproblem = data.screening?.aktuelle_symptomatik?.hauptproblem || 'verhalten_extern';
        const template = INTERVENTIONS_TEMPLATES[hauptproblem] || INTERVENTIONS_TEMPLATES.verhalten_extern;

        // Ich-Ziele aus ELDiB items
        const ichZiele = [];
        const allItems = this.getAllELDiBItems(data);
        const inArbeit = allItems.filter(i => i.status === 'in_arbeit');
        const nichtErreicht = allItems.filter(i => i.status === 'nicht_erreicht');

        // Ziele aus "in Arbeit" Items
        inArbeit.forEach(item => {
            if (item.zielformulierungen && item.zielformulierungen.length > 0) {
                ichZiele.push(item.zielformulierungen[0]);
            }
        });

        // Wenn weniger als 3, auch aus "nicht erreicht" nehmen (nächste Stufe)
        if (ichZiele.length < 3) {
            nichtErreicht.slice(0, 3 - ichZiele.length).forEach(item => {
                if (item.zielformulierungen && item.zielformulierungen.length > 0) {
                    ichZiele.push(item.zielformulierungen[0]);
                }
            });
        }

        return {
            allgemein: template.allgemein || [],
            situationen: template.situationen || [],
            ichZiele: ichZiele.slice(0, 6)
        };
    },

    // =========================================
    // 6. LERNZIELE
    // =========================================
    generateLernziele: function(data) {
        const lernziele = [];
        const allItems = this.getAllELDiBItems(data);

        // "in_arbeit" Items werden zu Lernzielen
        allItems.filter(i => i.status === 'in_arbeit').forEach(item => {
            lernziele.push({
                code: item.code,
                ziel: item.zielformulierungen?.[0] || item.description,
                massnahme: this.getMassnahme(item, data)
            });
        });

        // Wenn wenig "in_arbeit", nehme die ersten "nicht_erreicht" der aktuellen Stufe
        if (lernziele.length < 3) {
            allItems.filter(i => i.status === 'nicht_erreicht').slice(0, 3 - lernziele.length).forEach(item => {
                lernziele.push({
                    code: item.code,
                    ziel: item.zielformulierungen?.[0] || item.description,
                    massnahme: this.getMassnahme(item, data)
                });
            });
        }

        return lernziele.slice(0, 6);
    },

    getMassnahme: function(item, data) {
        const code = item.code || '';
        if (code.startsWith('V-')) {
            if (item.nr <= 8) return 'Strukturiertes Üben in Alltagssituationen mit Erwachsenenbegleitung';
            if (item.nr <= 14) return 'Routinen gemeinsam einüben, positive Verstärkung';
            if (item.nr <= 21) return 'Gruppenaktivitäten mit Reflexion, Rollenspiele';
            return 'Eigenverantwortung schrittweise übertragen, Selbstreflexion fördern';
        }
        if (code.startsWith('K-')) {
            if (item.nr <= 8) return 'Sprachförderung in Alltagssituationen';
            if (item.nr <= 14) return 'Gesprächsrunden, Partnerarbeit';
            if (item.nr <= 22) return 'Gruppengespräche, Gefühle thematisieren';
            return 'Reflexion, kreative Ausdrucksformen';
        }
        if (code.startsWith('SOZ-')) {
            if (item.nr <= 12) return 'Beziehungsaufbau, strukturierte Interaktion';
            if (item.nr <= 18) return 'Kooperative Spiele und Aktivitäten';
            if (item.nr <= 27) return 'Gruppenarbeit, Peer-Projekte';
            return 'Verantwortung in der Gruppe, Mentoring';
        }
        if (code.startsWith('KOG-')) {
            if (item.nr <= 14) return 'Sensorische und spielerische Förderung';
            if (item.nr <= 31) return 'Handlungsorientiertes Lernen, Alltagsmathematik';
            if (item.nr <= 48) return 'Strukturierte Lerneinheiten, differenzierte Aufgaben';
            return 'Komplexe Projekte, selbstgesteuertes Lernen';
        }
        return 'Individuell angepasste Förderung';
    },

    // =========================================
    // 7. WARNSIGNALE
    // =========================================
    generateWarnsignale: function(data) {
        if (typeof WARNSIGNAL_TEMPLATES === 'undefined') {
            return { guterTag: [], vorsicht: [], eskalation: [], notfallPlan: [] };
        }

        const hauptproblem = data.screening?.aktuelle_symptomatik?.hauptproblem || 'verhalten_extern';
        const template = WARNSIGNAL_TEMPLATES[hauptproblem] || WARNSIGNAL_TEMPLATES.verhalten_extern;

        return {
            guterTag: template.guterTag || [],
            vorsicht: template.vorsicht || [],
            eskalation: template.eskalation || [],
            notfallPlan: template.notfallPlan || []
        };
    },

    // =========================================
    // 8. EMPFEHLUNGEN
    // =========================================
    generateEmpfehlungen: function(data) {
        const abklaerung = [];
        const hypothesen = this.generateHypothesen(data);

        hypothesen.filter(h => h.konfidenz >= 40).forEach(h => {
            const istDringend = h.empfehlung.toUpperCase().includes('SOFORT');
            abklaerung.push({
                text: h.empfehlung,
                dringlichkeit: istDringend ? 'SOFORT' : (h.konfidenz >= 60 ? 'ZEITNAH' : 'EMPFOHLEN'),
                grund: `${h.name} (${h.konfidenz}% Konfidenz)`
            });
        });

        // Trauma-Check
        const traumaEvents = data.screening?.trauma?.belastende_ereignisse || [];
        const hasMissbrauch = traumaEvents.some(e => ['misshandlung', 'sexueller_missbrauch', 'vernachlaessigung'].includes(e));
        if (hasMissbrauch) {
            abklaerung.unshift({
                text: 'SOFORT: Kinderschutz prüfen - Meldung an zuständige Stelle',
                dringlichkeit: 'SOFORT',
                grund: 'Hinweise auf Kindeswohlgefährdung'
            });
        }

        // Selbstverletzung
        if ((data.screening?.emotionen?.depression || []).includes('selbstverletzung')) {
            abklaerung.unshift({
                text: 'SOFORT: Kinder- und jugendpsychiatrische Notfallvorstellung',
                dringlichkeit: 'SOFORT',
                grund: 'Hinweise auf Selbstverletzung/Suizidalität'
            });
        }

        // Sort: SOFORT first
        abklaerung.sort((a, b) => {
            const prio = { 'SOFORT': 0, 'ZEITNAH': 1, 'EMPFOHLEN': 2 };
            return (prio[a.dringlichkeit] || 2) - (prio[b.dringlichkeit] || 2);
        });

        return { abklaerung };
    },

    // =========================================
    // 9. SCREENING AMPELN
    // =========================================
    evaluateScreening: function(data) {
        const ampeln = {};
        if (typeof SCREENING_DATA === 'undefined') return ampeln;

        Object.entries(SCREENING_DATA).forEach(([key, modul]) => {
            if (modul.auswertung && data.screening?.[key]) {
                ampeln[key] = modul.auswertung(data.screening[key]);
            }
        });

        return ampeln;
    },

    // =========================================
    // HELPER FUNCTIONS
    // =========================================
    getELDiBStufen: function(data) {
        const stufen = {};
        ['verhalten', 'kommunikation', 'sozialisation', 'kognition'].forEach(bereich => {
            if (data.eldib?.[bereich]?.stufe) {
                stufen[bereich] = data.eldib[bereich].stufe;
            }
        });
        return stufen;
    },

    getAllELDiBItems: function(data) {
        const items = [];
        ['verhalten', 'kommunikation', 'sozialisation', 'kognition'].forEach(bereich => {
            const bereichItems = data.eldib?.[bereich]?.items || [];
            bereichItems.forEach(item => {
                // Enrich with data from ELDIB_DATA if available
                let fullItem = { ...item, bereich };
                if (typeof ELDIB_DATA !== 'undefined') {
                    const bereichData = ELDIB_DATA[bereich];
                    if (bereichData) {
                        Object.values(bereichData.stufen).forEach(stufe => {
                            const found = stufe.items.find(i => i.code === item.code);
                            if (found) {
                                fullItem = { ...fullItem, ...found };
                            }
                        });
                    }
                }
                items.push(fullItem);
            });
        });
        return items;
    }
};
