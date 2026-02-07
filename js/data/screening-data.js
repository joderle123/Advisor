/**
 * Klinisches Screening - 9 Module mit Ampelsystem
 * Jedes Modul enthält Fragen mit Antwortoptionen und Gewichtungen
 * Ampel: gruen (unauffällig) | gelb (grenzwertig) | rot (auffällig)
 */

const SCREENING_DATA = {
    aktuelle_symptomatik: {
        name: "Aktuelle Symptomatik",
        icon: "📋",
        fragen: [
            {
                id: "hauptproblem",
                text: "Hauptgrund der Vorstellung",
                typ: "single",
                optionen: [
                    { value: "verhalten_extern", label: "Externalisierendes Verhalten", desc: "Aggression, Wutanfälle, Verweigerung", icon: "💥" },
                    { value: "verhalten_intern", label: "Internalisierendes Verhalten", desc: "Rückzug, Ängste, Traurigkeit", icon: "😢" },
                    { value: "aufmerksamkeit", label: "Aufmerksamkeitsprobleme", desc: "Konzentration, Unruhe, Impulsivität", icon: "🎯" },
                    { value: "sozial", label: "Soziale Schwierigkeiten", desc: "Probleme mit Gleichaltrigen", icon: "👥" },
                    { value: "lernen", label: "Schulische Probleme", desc: "Lernrückstände, Leistungsabfall", icon: "📚" },
                    { value: "entwicklung", label: "Entwicklungsverzögerung", desc: "Allgemeine Entwicklungsprobleme", icon: "📈" }
                ]
            },
            {
                id: "symptom_beginn",
                text: "Seit wann bestehen die Schwierigkeiten?",
                typ: "single",
                optionen: [
                    { value: "immer", label: "Schon immer", desc: "Von Anfang an" },
                    { value: "frueh", label: "Frühe Kindheit", desc: "Vor dem 6. Lebensjahr" },
                    { value: "schulstart", label: "Seit Schulbeginn", desc: "Mit der Einschulung" },
                    { value: "kuerzlich", label: "Seit kurzem", desc: "Weniger als 6 Monate" },
                    { value: "ereignis", label: "Nach einem Ereignis", desc: "Nach bestimmtem Vorfall" }
                ]
            },
            {
                id: "schweregrad",
                text: "Wie stark sind die Schwierigkeiten?",
                typ: "single",
                optionen: [
                    { value: "leicht", label: "Leicht", desc: "Gelegentlich, wenig Beeinträchtigung" },
                    { value: "mittel", label: "Mittel", desc: "Regelmäßig, deutliche Beeinträchtigung" },
                    { value: "schwer", label: "Schwer", desc: "Täglich, massive Beeinträchtigung" }
                ]
            }
        ]
    },

    aufmerksamkeit: {
        name: "Aufmerksamkeit & Aktivität",
        icon: "🎯",
        klinisch: "ADHS-Screening",
        fragen: [
            {
                id: "unaufmerksam",
                text: "Unaufmerksamkeit (mind. 6 für Diagnose)",
                typ: "multi",
                optionen: [
                    { value: "fluechtigkeit", label: "Macht Flüchtigkeitsfehler", gewicht: 1 },
                    { value: "nicht_zuhoeren", label: "Scheint nicht zuzuhören", gewicht: 1 },
                    { value: "nicht_folgen", label: "Kann Anweisungen nicht folgen", gewicht: 1 },
                    { value: "organisation", label: "Probleme mit Organisation", gewicht: 1 },
                    { value: "vermeidet_anstrengung", label: "Vermeidet geistige Anstrengung", gewicht: 1 },
                    { value: "verliert_dinge", label: "Verliert häufig Dinge", gewicht: 1 },
                    { value: "ablenkbar", label: "Leicht ablenkbar", gewicht: 1 },
                    { value: "vergesslich", label: "Vergesslich im Alltag", gewicht: 1 },
                    { value: "aufmerksamkeit_halten", label: "Kann Aufmerksamkeit nicht halten", gewicht: 1 }
                ]
            },
            {
                id: "hyperaktiv",
                text: "Hyperaktivität",
                typ: "multi",
                optionen: [
                    { value: "zappelig", label: "Zappelt, rutscht auf Stuhl", gewicht: 1 },
                    { value: "aufstehen", label: "Steht häufig auf", gewicht: 1 },
                    { value: "rennen", label: "Rennt/klettert unangemessen", gewicht: 1 },
                    { value: "laut", label: "Kann nicht leise spielen", gewicht: 1 },
                    { value: "getrieben", label: "Wie von Motor getrieben", gewicht: 1 },
                    { value: "redet_viel", label: "Redet übermäßig viel", gewicht: 1 }
                ]
            },
            {
                id: "impulsiv",
                text: "Impulsivität",
                typ: "multi",
                optionen: [
                    { value: "herausplatzen", label: "Platzt mit Antworten heraus", gewicht: 1 },
                    { value: "nicht_warten", label: "Kann nicht warten", gewicht: 1 },
                    { value: "unterbrechen", label: "Unterbricht/stört andere", gewicht: 1 }
                ]
            },
            {
                id: "adhs_zusatz",
                text: "Zusatzkriterien",
                typ: "multi",
                optionen: [
                    { value: "vor_12", label: "Symptome vor dem 12. Lebensjahr", gewicht: 2 },
                    { value: "mehrere_settings", label: "In mehreren Bereichen (Schule + Zuhause)", gewicht: 2 },
                    { value: "beeintraechtigung", label: "Deutliche Beeinträchtigung", gewicht: 2 }
                ]
            }
        ],
        auswertung: function(antworten) {
            const unaufmerksam = (antworten.unaufmerksam || []).length;
            const hyperaktiv = (antworten.hyperaktiv || []).length;
            const impulsiv = (antworten.impulsiv || []).length;
            const zusatz = (antworten.adhs_zusatz || []).length;
            const gesamt = unaufmerksam + hyperaktiv + impulsiv;

            if (gesamt >= 10 && zusatz >= 2) return { ampel: 'rot', text: 'Deutliche ADHS-Hinweise', score: gesamt };
            if (gesamt >= 6) return { ampel: 'gelb', text: 'Grenzwertige Aufmerksamkeitsprobleme', score: gesamt };
            return { ampel: 'gruen', text: 'Unauffällig', score: gesamt };
        }
    },

    emotionen: {
        name: "Emotionen & Ängste",
        icon: "😢",
        klinisch: "Angst-/Depressions-Screening",
        fragen: [
            {
                id: "angst",
                text: "Ängste und Sorgen",
                typ: "multi",
                optionen: [
                    { value: "trennungsangst", label: "Trennungsangst", gewicht: 1 },
                    { value: "soziale_angst", label: "Soziale Ängste", gewicht: 1 },
                    { value: "leistungsangst", label: "Leistungs-/Prüfungsangst", gewicht: 1 },
                    { value: "spezifische_angst", label: "Spezifische Phobien", gewicht: 1 },
                    { value: "generalisiert", label: "Allgemeine Sorgen/Grübeln", gewicht: 1 },
                    { value: "panik", label: "Panikanfälle", gewicht: 2 },
                    { value: "zwang", label: "Zwangshandlungen/-gedanken", gewicht: 2 }
                ]
            },
            {
                id: "depression",
                text: "Traurigkeit und Stimmung",
                typ: "multi",
                optionen: [
                    { value: "traurig", label: "Häufig traurig/niedergeschlagen", gewicht: 1 },
                    { value: "freudlos", label: "Verlust von Freude/Interesse", gewicht: 2 },
                    { value: "rueckzug", label: "Sozialer Rückzug", gewicht: 1 },
                    { value: "schlaf", label: "Schlafprobleme", gewicht: 1 },
                    { value: "appetit", label: "Appetitveränderungen", gewicht: 1 },
                    { value: "wertlos", label: "Gefühl der Wertlosigkeit", gewicht: 2 },
                    { value: "selbstverletzung", label: "Selbstverletzung/Suizidalität", gewicht: 3 }
                ]
            },
            {
                id: "emotionsregulation",
                text: "Emotionsregulation",
                typ: "multi",
                optionen: [
                    { value: "wutausbrueche", label: "Häufige Wutausbrüche", gewicht: 1 },
                    { value: "intensiv", label: "Sehr intensive Emotionen", gewicht: 1 },
                    { value: "schnell_wechselnd", label: "Schnell wechselnde Stimmung", gewicht: 1 },
                    { value: "erholung_langsam", label: "Langsame Erholung nach Aufregung", gewicht: 1 },
                    { value: "kein_benennen", label: "Kann Gefühle nicht benennen", gewicht: 1 }
                ]
            }
        ],
        auswertung: function(antworten) {
            const angst = (antworten.angst || []).length;
            const depression = (antworten.depression || []).length;
            const regulation = (antworten.emotionsregulation || []).length;
            const hasSelbstverletzung = (antworten.depression || []).includes('selbstverletzung');
            const gesamt = angst + depression + regulation;

            if (hasSelbstverletzung) return { ampel: 'rot', text: 'DRINGEND: Selbstverletzung/Suizidalität', score: gesamt };
            if (gesamt >= 8) return { ampel: 'rot', text: 'Deutliche emotionale Belastung', score: gesamt };
            if (gesamt >= 4) return { ampel: 'gelb', text: 'Grenzwertige emotionale Auffälligkeiten', score: gesamt };
            return { ampel: 'gruen', text: 'Unauffällig', score: gesamt };
        }
    },

    soziales: {
        name: "Soziales & Beziehungen",
        icon: "👥",
        klinisch: "ASD/Soziale Kompetenz Screening",
        fragen: [
            {
                id: "soziale_interaktion",
                text: "Soziale Interaktion",
                typ: "multi",
                optionen: [
                    { value: "blickkontakt", label: "Wenig Blickkontakt", gewicht: 1 },
                    { value: "kein_interesse", label: "Wenig Interesse an Gleichaltrigen", gewicht: 1 },
                    { value: "kein_teilen", label: "Teilt Freude/Interessen nicht", gewicht: 1 },
                    { value: "reziprozitaet", label: "Schwierigkeiten mit Gegenseitigkeit", gewicht: 1 },
                    { value: "emotionserkennung", label: "Erkennt Emotionen anderer schlecht", gewicht: 1 },
                    { value: "isolation", label: "Wird von Gruppe ausgeschlossen", gewicht: 1 }
                ]
            },
            {
                id: "kommunikation_sozial",
                text: "Soziale Kommunikation",
                typ: "multi",
                optionen: [
                    { value: "gespraechsfuehrung", label: "Schwierigkeiten in Gesprächen", gewicht: 1 },
                    { value: "nonverbal", label: "Versteht nonverbale Signale schlecht", gewicht: 1 },
                    { value: "woertlich", label: "Nimmt Dinge wörtlich", gewicht: 1 },
                    { value: "monoton", label: "Monotone/auffällige Sprechweise", gewicht: 1 }
                ]
            },
            {
                id: "rigidität",
                text: "Rigides Verhalten (ASD-Marker)",
                typ: "multi",
                optionen: [
                    { value: "routinen", label: "Starkes Bedürfnis nach Routinen", gewicht: 1 },
                    { value: "spezialinteressen", label: "Intensive Spezialinteressen", gewicht: 1 },
                    { value: "sensorik", label: "Sensorische Besonderheiten", gewicht: 1 },
                    { value: "stereotypien", label: "Stereotype Bewegungen", gewicht: 2 },
                    { value: "veraenderung", label: "Massive Probleme bei Veränderungen", gewicht: 1 }
                ]
            }
        ],
        auswertung: function(antworten) {
            const interaktion = (antworten.soziale_interaktion || []).length;
            const kommunikation = (antworten.kommunikation_sozial || []).length;
            const rigidität = (antworten.rigidität || []).length;
            const gesamt = interaktion + kommunikation + rigidität;

            if (gesamt >= 8 && rigidität >= 2) return { ampel: 'rot', text: 'Deutliche Hinweise auf ASD', score: gesamt };
            if (gesamt >= 5) return { ampel: 'gelb', text: 'Grenzwertige soziale Auffälligkeiten', score: gesamt };
            return { ampel: 'gruen', text: 'Unauffällig', score: gesamt };
        }
    },

    verhalten: {
        name: "Verhalten & Regeln",
        icon: "⚡",
        klinisch: "ODD/Sozialverhaltensstörung Screening",
        fragen: [
            {
                id: "opposition",
                text: "Oppositionelles Verhalten",
                typ: "multi",
                optionen: [
                    { value: "wutausbrueche", label: "Häufige Wutausbrüche", gewicht: 1 },
                    { value: "streitet", label: "Streitet häufig mit Erwachsenen", gewicht: 1 },
                    { value: "verweigert", label: "Verweigert aktiv Regeln", gewicht: 1 },
                    { value: "provoziert", label: "Provoziert andere absichtlich", gewicht: 1 },
                    { value: "schuld_andere", label: "Gibt anderen die Schuld", gewicht: 1 },
                    { value: "empfindlich", label: "Leicht reizbar/empfindlich", gewicht: 1 },
                    { value: "boshaft", label: "Boshaft oder rachsüchtig", gewicht: 2 }
                ]
            },
            {
                id: "aggression",
                text: "Aggressives Verhalten",
                typ: "multi",
                optionen: [
                    { value: "verbal_aggressiv", label: "Verbal aggressiv (beleidigen, drohen)", gewicht: 1 },
                    { value: "koerperlich", label: "Körperlich aggressiv", gewicht: 2 },
                    { value: "sachbeschaedigung", label: "Zerstört Gegenstände", gewicht: 1 },
                    { value: "mobbing", label: "Mobbt/schüchtert ein", gewicht: 2 },
                    { value: "tierquaelerei", label: "Tierquälerei", gewicht: 3 }
                ]
            },
            {
                id: "dissozial",
                text: "Dissoziales Verhalten",
                typ: "multi",
                optionen: [
                    { value: "luegen", label: "Häufiges Lügen", gewicht: 1 },
                    { value: "stehlen", label: "Stehlen", gewicht: 2 },
                    { value: "schulschwaenzen", label: "Schule schwänzen", gewicht: 1 },
                    { value: "weglaufen", label: "Von zu Hause weglaufen", gewicht: 2 }
                ]
            }
        ],
        auswertung: function(antworten) {
            const opposition = (antworten.opposition || []).length;
            const aggression = (antworten.aggression || []).length;
            const dissozial = (antworten.dissozial || []).length;
            const gesamt = opposition + aggression + dissozial;

            if (aggression >= 3 || dissozial >= 2) return { ampel: 'rot', text: 'Deutliche Verhaltensauffälligkeiten', score: gesamt };
            if (opposition >= 4) return { ampel: 'rot', text: 'Deutliche oppositionelle Merkmale', score: gesamt };
            if (gesamt >= 5) return { ampel: 'gelb', text: 'Grenzwertige Verhaltensauffälligkeiten', score: gesamt };
            return { ampel: 'gruen', text: 'Unauffällig', score: gesamt };
        }
    },

    entwicklung: {
        name: "Entwicklungsgeschichte",
        icon: "👶",
        fragen: [
            {
                id: "schwangerschaft",
                text: "Schwangerschaft & Geburt",
                typ: "multi",
                optionen: [
                    { value: "komplikationen", label: "Komplikationen in der Schwangerschaft", gewicht: 1 },
                    { value: "fruehgeburt", label: "Frühgeburt", gewicht: 2 },
                    { value: "geburtskomplikationen", label: "Komplikationen bei der Geburt", gewicht: 1 },
                    { value: "substanzen", label: "Substanzkonsum in Schwangerschaft", gewicht: 2 }
                ]
            },
            {
                id: "meilensteine",
                text: "Entwicklungsmeilensteine",
                typ: "multi",
                optionen: [
                    { value: "motorik_spaet", label: "Motorische Entwicklung verzögert", gewicht: 1 },
                    { value: "sprache_spaet", label: "Sprachentwicklung verzögert", gewicht: 1 },
                    { value: "sauberkeit_spaet", label: "Sauberkeit verspätet", gewicht: 1 },
                    { value: "regression", label: "Entwicklungsrückschritte", gewicht: 2 }
                ]
            },
            {
                id: "vorgeschichte",
                text: "Bisherige Maßnahmen",
                typ: "multi",
                optionen: [
                    { value: "fruehfoerderung", label: "Frühförderung", gewicht: 0 },
                    { value: "ergotherapie", label: "Ergotherapie", gewicht: 0 },
                    { value: "logopaedie", label: "Logopädie", gewicht: 0 },
                    { value: "psychotherapie", label: "Psychotherapie", gewicht: 0 },
                    { value: "psychiatrie", label: "Kinder-/Jugendpsychiatrie", gewicht: 1 },
                    { value: "medikation", label: "Medikamentöse Behandlung", gewicht: 1 }
                ]
            }
        ],
        auswertung: function(antworten) {
            const schwangerschaft = (antworten.schwangerschaft || []).length;
            const meilensteine = (antworten.meilensteine || []).length;
            const gesamt = schwangerschaft + meilensteine;

            if (gesamt >= 4) return { ampel: 'rot', text: 'Deutlich belastete Entwicklungsgeschichte', score: gesamt };
            if (gesamt >= 2) return { ampel: 'gelb', text: 'Auffälligkeiten in der Entwicklung', score: gesamt };
            return { ampel: 'gruen', text: 'Unauffällige Entwicklung', score: gesamt };
        }
    },

    familie: {
        name: "Familie & Umfeld",
        icon: "👨‍👩‍👧‍👦",
        fragen: [
            {
                id: "familienstruktur",
                text: "Familienstruktur",
                typ: "single",
                optionen: [
                    { value: "kernfamilie", label: "Kernfamilie (beide Eltern)", gewicht: 0 },
                    { value: "alleinerziehend", label: "Alleinerziehend", gewicht: 1 },
                    { value: "patchwork", label: "Patchworkfamilie", gewicht: 1 },
                    { value: "pflegefamilie", label: "Pflegefamilie", gewicht: 2 },
                    { value: "heim", label: "Heimunterbringung", gewicht: 2 }
                ]
            },
            {
                id: "belastungen_familie",
                text: "Familiäre Belastungen",
                typ: "multi",
                optionen: [
                    { value: "trennung", label: "Trennung/Scheidung", gewicht: 1 },
                    { value: "psychisch_eltern", label: "Psychische Erkrankung Elternteil", gewicht: 2 },
                    { value: "sucht_eltern", label: "Suchtproblematik Elternteil", gewicht: 2 },
                    { value: "gewalt", label: "Häusliche Gewalt", gewicht: 3 },
                    { value: "armut", label: "Finanzielle Schwierigkeiten", gewicht: 1 },
                    { value: "migration", label: "Migrationshintergrund/Sprachbarrieren", gewicht: 1 },
                    { value: "geschwister_probleme", label: "Geschwisterrivalität/-probleme", gewicht: 1 }
                ]
            },
            {
                id: "erziehung",
                text: "Erziehungsstil",
                typ: "single",
                optionen: [
                    { value: "autoritativ", label: "Autoritativ (warmherzig + Grenzen)", gewicht: 0 },
                    { value: "permissiv", label: "Permissiv (nachgiebig)", gewicht: 1 },
                    { value: "autoritaer", label: "Autoritär (streng, wenig Wärme)", gewicht: 2 },
                    { value: "vernachlaessigend", label: "Vernachlässigend", gewicht: 3 },
                    { value: "inkonsistent", label: "Inkonsistent", gewicht: 2 }
                ]
            }
        ],
        auswertung: function(antworten) {
            const belastungen = (antworten.belastungen_familie || []).length;
            const hasGewalt = (antworten.belastungen_familie || []).includes('gewalt');

            if (hasGewalt) return { ampel: 'rot', text: 'DRINGEND: Häusliche Gewalt', score: belastungen };
            if (belastungen >= 4) return { ampel: 'rot', text: 'Hoch belastetes Familiensystem', score: belastungen };
            if (belastungen >= 2) return { ampel: 'gelb', text: 'Familiäre Belastungen vorhanden', score: belastungen };
            return { ampel: 'gruen', text: 'Stabiles Familiensystem', score: belastungen };
        }
    },

    trauma: {
        name: "Trauma & Belastung",
        icon: "⚠️",
        fragen: [
            {
                id: "belastende_ereignisse",
                text: "Belastende Lebensereignisse",
                typ: "multi",
                optionen: [
                    { value: "verlust", label: "Verlust einer Bezugsperson", gewicht: 2 },
                    { value: "misshandlung", label: "Körperliche Misshandlung", gewicht: 3 },
                    { value: "vernachlaessigung", label: "Vernachlässigung", gewicht: 3 },
                    { value: "sexueller_missbrauch", label: "Sexueller Missbrauch", gewicht: 3 },
                    { value: "mobbing_erfahrung", label: "Mobbing-Erfahrung", gewicht: 2 },
                    { value: "unfall", label: "Schwerer Unfall/Krankheit", gewicht: 1 },
                    { value: "flucht", label: "Flucht-/Kriegserfahrung", gewicht: 3 },
                    { value: "zeuge_gewalt", label: "Zeuge von Gewalt", gewicht: 2 }
                ]
            },
            {
                id: "trauma_symptome",
                text: "Trauma-Anzeichen",
                typ: "multi",
                optionen: [
                    { value: "albtraeume", label: "Albträume/Schlafstörungen", gewicht: 1 },
                    { value: "flashbacks", label: "Flashbacks/Wiedererleben", gewicht: 2 },
                    { value: "vermeidung", label: "Vermeidungsverhalten", gewicht: 1 },
                    { value: "schreckhaft", label: "Erhöhte Schreckhaftigkeit", gewicht: 1 },
                    { value: "dissoziation", label: "Dissoziative Symptome", gewicht: 2 },
                    { value: "regression_trauma", label: "Entwicklungsrückschritte", gewicht: 1 }
                ]
            }
        ],
        auswertung: function(antworten) {
            const ereignisse = (antworten.belastende_ereignisse || []).length;
            const symptome = (antworten.trauma_symptome || []).length;
            const hasMissbrauch = (antworten.belastende_ereignisse || []).some(e =>
                ['misshandlung', 'sexueller_missbrauch', 'vernachlaessigung'].includes(e)
            );

            if (hasMissbrauch) return { ampel: 'rot', text: 'DRINGEND: Kinderschutz prüfen', score: ereignisse + symptome };
            if (ereignisse >= 2 && symptome >= 2) return { ampel: 'rot', text: 'Deutliche Trauma-Hinweise', score: ereignisse + symptome };
            if (ereignisse >= 1 && symptome >= 1) return { ampel: 'gelb', text: 'Belastungserfahrungen vorhanden', score: ereignisse + symptome };
            return { ampel: 'gruen', text: 'Keine bekannten Traumata', score: 0 };
        }
    },

    ressourcen: {
        name: "Ressourcen & Schutzfaktoren",
        icon: "💪",
        fragen: [
            {
                id: "kind_ressourcen",
                text: "Stärken des Kindes",
                typ: "multi",
                optionen: [
                    { value: "intelligent", label: "Gute kognitive Fähigkeiten", gewicht: 1 },
                    { value: "kreativ", label: "Kreativität", gewicht: 1 },
                    { value: "humor", label: "Humor", gewicht: 1 },
                    { value: "sportlich", label: "Sportliche Fähigkeiten", gewicht: 1 },
                    { value: "musikalisch", label: "Musikalische Begabung", gewicht: 1 },
                    { value: "hilfsbereit", label: "Hilfsbereitschaft", gewicht: 1 },
                    { value: "empathisch", label: "Einfühlungsvermögen", gewicht: 1 },
                    { value: "neugierig", label: "Neugier/Wissbegier", gewicht: 1 },
                    { value: "bindungsfaehig", label: "Gute Bindungsfähigkeit", gewicht: 2 }
                ]
            },
            {
                id: "umfeld_ressourcen",
                text: "Ressourcen im Umfeld",
                typ: "multi",
                optionen: [
                    { value: "bezugsperson", label: "Stabile Bezugsperson vorhanden", gewicht: 2 },
                    { value: "freunde", label: "Mindestens ein/e FreundIn", gewicht: 1 },
                    { value: "schule_unterstuetzung", label: "Unterstützende Schule", gewicht: 1 },
                    { value: "verein", label: "Verein/Freizeitaktivität", gewicht: 1 },
                    { value: "therapeut", label: "Therapeutische Anbindung", gewicht: 1 },
                    { value: "netzwerk", label: "Gutes soziales Netzwerk", gewicht: 1 }
                ]
            }
        ],
        auswertung: function(antworten) {
            const kind = (antworten.kind_ressourcen || []).length;
            const umfeld = (antworten.umfeld_ressourcen || []).length;
            const gesamt = kind + umfeld;

            if (gesamt >= 6) return { ampel: 'gruen', text: 'Gute Ressourcenlage', score: gesamt };
            if (gesamt >= 3) return { ampel: 'gelb', text: 'Einige Ressourcen vorhanden', score: gesamt };
            return { ampel: 'rot', text: 'Wenig Ressourcen/Schutzfaktoren', score: gesamt };
        }
    }
};

/**
 * ABC-Analyse Funktionen (Funktionale Verhaltensanalyse)
 */
const VERHALTENS_FUNKTIONEN = [
    { value: "aufmerksamkeit", label: "Aufmerksamkeit erlangen", desc: "Verhalten tritt auf, um Beachtung zu bekommen", icon: "👀" },
    { value: "vermeidung", label: "Vermeidung/Flucht", desc: "Verhalten hilft, einer Anforderung zu entkommen", icon: "🏃" },
    { value: "gegenstand", label: "Zugang zu etwas", desc: "Verhalten dient dazu, etwas zu bekommen", icon: "🎁" },
    { value: "kontrolle", label: "Kontrolle/Autonomie", desc: "Verhalten dient der Selbstbestimmung", icon: "👑" },
    { value: "sensorisch", label: "Sensorische Stimulation", desc: "Verhalten fühlt sich gut an oder reguliert", icon: "🌊" }
];
