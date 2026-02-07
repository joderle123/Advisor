/**
 * Synthese-Regeln: Hypothesen, Bedürfnisse, Interventionen, Warnsignale
 * Das "klinische Wissen" des Systems
 */

const HYPOTHESIS_RULES = [
    {
        id: 'adhs',
        name: 'ADHS (Aufmerksamkeitsdefizit-/Hyperaktivitätsstörung)',
        bedingungen: function(data) {
            const aufm = data.screening?.aufmerksamkeit || {};
            const unaufm = (aufm.unaufmerksam || []).length;
            const hyp = (aufm.hyperaktiv || []).length;
            const imp = (aufm.impulsiv || []).length;
            const zusatz = (aufm.adhs_zusatz || []).length;
            const beginn = data.screening?.aktuelle_symptomatik?.symptom_beginn;

            let konfidenz = 0;
            let evidenz = [];
            let gegenEvidenz = [];

            if (unaufm >= 6) { konfidenz += 25; evidenz.push(`${unaufm} Unaufmerksamkeits-Symptome`); }
            else if (unaufm >= 3) { konfidenz += 10; evidenz.push(`${unaufm} Unaufmerksamkeits-Hinweise`); }

            if (hyp + imp >= 6) { konfidenz += 25; evidenz.push(`${hyp + imp} Hyperaktivitäts-/Impulsivitäts-Symptome`); }
            else if (hyp + imp >= 3) { konfidenz += 10; evidenz.push(`${hyp + imp} Hyperaktivitäts-Hinweise`); }

            if ((aufm.adhs_zusatz || []).includes('vor_12')) { konfidenz += 15; evidenz.push('Symptome vor dem 12. Lebensjahr'); }
            if ((aufm.adhs_zusatz || []).includes('mehrere_settings')) { konfidenz += 15; evidenz.push('Symptome in mehreren Settings'); }
            if ((aufm.adhs_zusatz || []).includes('beeintraechtigung')) { konfidenz += 10; evidenz.push('Deutliche Beeinträchtigung'); }

            if (beginn === 'immer' || beginn === 'frueh') { konfidenz += 10; evidenz.push('Früher Beginn'); }

            // ELDiB-Marker
            const vItems = data.eldib?.verhalten?.items || [];
            const wartenNicht = vItems.find(i => i.code === 'V-10' && i.status === 'nicht_erreicht');
            const sitzenNicht = vItems.find(i => i.code === 'V-11' && i.status === 'nicht_erreicht');
            if (wartenNicht) { konfidenz += 5; evidenz.push('ELDiB: Warten nicht erreicht (V-10)'); }
            if (sitzenNicht) { konfidenz += 5; evidenz.push('ELDiB: Sitzen nicht erreicht (V-11)'); }

            // Gegen-Evidenz
            if (beginn === 'kuerzlich' || beginn === 'ereignis') { konfidenz -= 15; gegenEvidenz.push('Später/reaktiver Beginn'); }
            if ((data.screening?.trauma?.belastende_ereignisse || []).length >= 2) { gegenEvidenz.push('Trauma könnte ADHS-ähnliche Symptome erklären'); }

            return {
                konfidenz: Math.min(95, Math.max(0, konfidenz)),
                evidenz,
                gegenEvidenz,
                empfehlung: konfidenz >= 50 ? 'Kinderpsychiatrische/neuropädiatrische Abklärung empfohlen' : 'Bei Verdacht weiter beobachten'
            };
        }
    },
    {
        id: 'odd',
        name: 'ODD (Störung mit oppositionellem Trotzverhalten)',
        bedingungen: function(data) {
            const verh = data.screening?.verhalten || {};
            const opp = (verh.opposition || []).length;
            const beginn = data.screening?.aktuelle_symptomatik?.symptom_beginn;

            let konfidenz = 0;
            let evidenz = [];
            let gegenEvidenz = [];

            if (opp >= 4) { konfidenz += 35; evidenz.push(`${opp} oppositionelle Symptome`); }
            else if (opp >= 2) { konfidenz += 15; evidenz.push(`${opp} oppositionelle Hinweise`); }

            if ((verh.opposition || []).includes('wutausbrueche')) { konfidenz += 10; evidenz.push('Häufige Wutausbrüche'); }
            if ((verh.opposition || []).includes('boshaft')) { konfidenz += 10; evidenz.push('Boshaftes/rachsüchtiges Verhalten'); }

            if (data.screening?.aktuelle_symptomatik?.hauptproblem === 'verhalten_extern') {
                konfidenz += 10; evidenz.push('Externalisierendes Verhalten als Hauptproblem');
            }

            // ELDiB-Marker
            const eldibV = data.eldib?.verhalten?.stufe || 3;
            if (eldibV <= 2) { konfidenz += 10; evidenz.push(`ELDiB Verhalten nur Stufe ${eldibV}`); }

            // ABC-Analyse
            if (data.verhaltensanalyse?.funktion === 'kontrolle') { konfidenz += 5; evidenz.push('Verhalten dient der Kontrolle/Autonomie'); }

            // Gegen-Evidenz
            if (beginn === 'kuerzlich' || beginn === 'ereignis') { gegenEvidenz.push('Kurzer Verlauf - könnte reaktiv sein'); }
            const traumaEvents = (data.screening?.trauma?.belastende_ereignisse || []).length;
            if (traumaEvents >= 2) { gegenEvidenz.push('Trauma könnte oppositionelles Verhalten erklären'); }

            return {
                konfidenz: Math.min(95, Math.max(0, konfidenz)),
                evidenz,
                gegenEvidenz,
                empfehlung: konfidenz >= 50 ? 'Kinder- und jugendpsychiatrische Abklärung empfohlen' : 'Pädagogische Strategien, Beobachtung'
            };
        }
    },
    {
        id: 'angst',
        name: 'Angststörung',
        bedingungen: function(data) {
            const emo = data.screening?.emotionen || {};
            const angstSymptome = (emo.angst || []).length;

            let konfidenz = 0;
            let evidenz = [];
            let gegenEvidenz = [];

            if (angstSymptome >= 3) { konfidenz += 30; evidenz.push(`${angstSymptome} Angst-Symptome`); }
            else if (angstSymptome >= 1) { konfidenz += 10; evidenz.push(`${angstSymptome} Angst-Hinweise`); }

            if ((emo.angst || []).includes('panik')) { konfidenz += 15; evidenz.push('Panikanfälle'); }
            if ((emo.angst || []).includes('zwang')) { konfidenz += 15; evidenz.push('Zwangssymptome'); }

            if (data.screening?.aktuelle_symptomatik?.hauptproblem === 'verhalten_intern') {
                konfidenz += 10; evidenz.push('Internalisierendes Verhalten als Hauptproblem');
            }

            // ELDiB sozial niedrig
            const sozStufe = data.eldib?.sozialisation?.stufe || 3;
            if (sozStufe <= 2) { konfidenz += 5; evidenz.push(`ELDiB Sozialisation Stufe ${sozStufe}`); }

            // Gegen-Evidenz
            if (data.screening?.aktuelle_symptomatik?.hauptproblem === 'verhalten_extern') {
                gegenEvidenz.push('Hauptproblem ist externalisierend');
            }

            return {
                konfidenz: Math.min(95, Math.max(0, konfidenz)),
                evidenz,
                gegenEvidenz,
                empfehlung: konfidenz >= 40 ? 'Psychotherapeutische Abklärung empfohlen (KVT)' : 'Beobachten, emotionale Unterstützung'
            };
        }
    },
    {
        id: 'depression',
        name: 'Depression / depressive Episode',
        bedingungen: function(data) {
            const emo = data.screening?.emotionen || {};
            const depr = (emo.depression || []).length;

            let konfidenz = 0;
            let evidenz = [];
            let gegenEvidenz = [];

            if (depr >= 4) { konfidenz += 35; evidenz.push(`${depr} depressive Symptome`); }
            else if (depr >= 2) { konfidenz += 15; evidenz.push(`${depr} depressive Hinweise`); }

            if ((emo.depression || []).includes('freudlos')) { konfidenz += 15; evidenz.push('Freudlosigkeit (Kardinalsymptom)'); }
            if ((emo.depression || []).includes('selbstverletzung')) { konfidenz += 20; evidenz.push('DRINGEND: Selbstverletzung/Suizidalität'); }
            if ((emo.depression || []).includes('wertlos')) { konfidenz += 10; evidenz.push('Wertlosigkeitsgefühle'); }

            return {
                konfidenz: Math.min(95, Math.max(0, konfidenz)),
                evidenz,
                gegenEvidenz,
                empfehlung: (emo.depression || []).includes('selbstverletzung')
                    ? 'SOFORT: Kinder- und jugendpsychiatrische Vorstellung'
                    : konfidenz >= 40 ? 'Psychotherapeutische Abklärung empfohlen' : 'Beobachten'
            };
        }
    },
    {
        id: 'asd',
        name: 'ASS (Autismus-Spektrum-Störung)',
        bedingungen: function(data) {
            const soz = data.screening?.soziales || {};
            const interaktion = (soz.soziale_interaktion || []).length;
            const kommunikation = (soz.kommunikation_sozial || []).length;
            const rigidität = (soz.rigidität || []).length;

            let konfidenz = 0;
            let evidenz = [];
            let gegenEvidenz = [];

            if (interaktion >= 3) { konfidenz += 20; evidenz.push(`${interaktion} Auffälligkeiten in sozialer Interaktion`); }
            if (kommunikation >= 2) { konfidenz += 15; evidenz.push(`${kommunikation} Auffälligkeiten in sozialer Kommunikation`); }
            if (rigidität >= 2) { konfidenz += 20; evidenz.push(`${rigidität} rigide Verhaltensweisen`); }

            if ((soz.rigidität || []).includes('stereotypien')) { konfidenz += 10; evidenz.push('Stereotype Bewegungen'); }

            const beginn = data.screening?.aktuelle_symptomatik?.symptom_beginn;
            if (beginn === 'immer') { konfidenz += 10; evidenz.push('Symptome seit jeher'); }

            // Gegen-Evidenz
            if (data.screening?.aktuelle_symptomatik?.hauptproblem === 'verhalten_extern') {
                gegenEvidenz.push('Externalisierendes Verhalten im Vordergrund');
            }

            return {
                konfidenz: Math.min(95, Math.max(0, konfidenz)),
                evidenz,
                gegenEvidenz,
                empfehlung: konfidenz >= 40 ? 'Spezialisierte ASS-Diagnostik empfohlen' : 'Beobachten'
            };
        }
    },
    {
        id: 'trauma',
        name: 'Traumafolgestörung / Anpassungsstörung',
        bedingungen: function(data) {
            const trauma = data.screening?.trauma || {};
            const ereignisse = (trauma.belastende_ereignisse || []).length;
            const symptome = (trauma.trauma_symptome || []).length;

            let konfidenz = 0;
            let evidenz = [];
            let gegenEvidenz = [];

            if (ereignisse >= 2) { konfidenz += 20; evidenz.push(`${ereignisse} belastende Ereignisse`); }
            else if (ereignisse >= 1) { konfidenz += 10; evidenz.push('Belastendes Lebensereignis'); }

            if (symptome >= 3) { konfidenz += 25; evidenz.push(`${symptome} Trauma-Symptome`); }
            else if (symptome >= 1) { konfidenz += 10; evidenz.push(`${symptome} Trauma-Hinweise`); }

            if ((trauma.trauma_symptome || []).includes('flashbacks')) { konfidenz += 15; evidenz.push('Flashbacks/Wiedererleben'); }
            if ((trauma.trauma_symptome || []).includes('dissoziation')) { konfidenz += 10; evidenz.push('Dissoziative Symptome'); }

            const beginn = data.screening?.aktuelle_symptomatik?.symptom_beginn;
            if (beginn === 'ereignis') { konfidenz += 15; evidenz.push('Beginn nach einem Ereignis'); }

            // Kindeswohlgefährdung
            const hasMissbrauch = (trauma.belastende_ereignisse || []).some(e =>
                ['misshandlung', 'sexueller_missbrauch', 'vernachlaessigung'].includes(e)
            );
            if (hasMissbrauch) { konfidenz += 20; evidenz.push('DRINGEND: Kindeswohlgefährdung'); }

            return {
                konfidenz: Math.min(95, Math.max(0, konfidenz)),
                evidenz,
                gegenEvidenz,
                empfehlung: hasMissbrauch
                    ? 'SOFORT: Kinderschutz, traumaspezifische Therapie'
                    : konfidenz >= 40 ? 'Traumaspezifische Diagnostik und Therapie empfohlen' : 'Beobachten'
            };
        }
    },
    {
        id: 'bindung',
        name: 'Bindungsproblematik',
        bedingungen: function(data) {
            const familie = data.screening?.familie || {};
            const trauma = data.screening?.trauma || {};

            let konfidenz = 0;
            let evidenz = [];
            let gegenEvidenz = [];

            const belastungen = familie.belastungen_familie || [];
            if (belastungen.includes('gewalt')) { konfidenz += 20; evidenz.push('Häusliche Gewalt'); }
            if (belastungen.includes('vernachlaessigung')) { konfidenz += 20; evidenz.push('Vernachlässigung'); }
            if (belastungen.includes('psychisch_eltern')) { konfidenz += 10; evidenz.push('Psychische Erkrankung Elternteil'); }
            if (belastungen.includes('sucht_eltern')) { konfidenz += 10; evidenz.push('Suchtproblematik Elternteil'); }

            if (familie.familienstruktur === 'pflegefamilie' || familie.familienstruktur === 'heim') {
                konfidenz += 15; evidenz.push('Fremdunterbringung');
            }

            if (familie.erziehung === 'vernachlaessigend') { konfidenz += 15; evidenz.push('Vernachlässigender Erziehungsstil'); }
            if (familie.erziehung === 'inkonsistent') { konfidenz += 10; evidenz.push('Inkonsistenter Erziehungsstil'); }

            // ELDiB sozial
            const sozStufe = data.eldib?.sozialisation?.stufe || 3;
            if (sozStufe <= 1) { konfidenz += 10; evidenz.push('ELDiB Sozialisation Stufe I'); }

            // Gegen-Evidenz
            const ressourcen = data.screening?.ressourcen || {};
            if ((ressourcen.kind_ressourcen || []).includes('bindungsfaehig')) {
                konfidenz -= 10; gegenEvidenz.push('Kind zeigt Bindungsfähigkeit');
            }
            if ((ressourcen.umfeld_ressourcen || []).includes('bezugsperson')) {
                gegenEvidenz.push('Stabile Bezugsperson vorhanden');
            }

            return {
                konfidenz: Math.min(95, Math.max(0, konfidenz)),
                evidenz,
                gegenEvidenz,
                empfehlung: konfidenz >= 40 ? 'Bindungsorientierte Beratung/Therapie empfohlen' : 'Beziehungsangebot stärken'
            };
        }
    }
];

/**
 * Bedürfnis-Regeln: Welche Grundbedürfnisse hat das Kind?
 */
const BEDUERFNIS_REGELN = [
    {
        beduerfnis: "Sichere Beziehung",
        icon: "🛡️",
        check: function(data) {
            const sozStufe = data.eldib?.sozialisation?.stufe || 3;
            const famBelastung = (data.screening?.familie?.belastungen_familie || []).length;
            const hasTrauma = (data.screening?.trauma?.belastende_ereignisse || []).length > 0;
            if (sozStufe <= 2 || famBelastung >= 3 || hasTrauma) {
                return {
                    wichtigkeit: 'HOCH',
                    begruendung: 'Niedrige soziale Entwicklungsstufe und/oder familiäre Belastungen deuten auf unerfülltes Bindungsbedürfnis hin.',
                    umsetzung: [
                        'Feste Bezugsperson in der Schule etablieren',
                        'Verlässliche, vorhersagbare Routinen schaffen',
                        'Beziehung vor Erziehung: Erst Vertrauen, dann Anforderungen',
                        'Regelmäßige 1:1-Zeit einplanen'
                    ]
                };
            }
            return null;
        }
    },
    {
        beduerfnis: "Struktur & Vorhersagbarkeit",
        icon: "📐",
        check: function(data) {
            const vStufe = data.eldib?.verhalten?.stufe || 3;
            const hasADHS = (data.screening?.aufmerksamkeit?.unaufmerksam || []).length >= 3;
            if (vStufe <= 2 || hasADHS) {
                return {
                    wichtigkeit: 'HOCH',
                    begruendung: 'Schwierigkeiten mit Selbstregulation erfordern externe Strukturhilfen.',
                    umsetzung: [
                        'Visuellen Tagesplan einführen',
                        'Klare, kurze Anweisungen geben',
                        'Übergänge ankündigen und begleiten',
                        'Timer/Zeitgeber nutzen',
                        'Regeln positiv formulieren und visualisieren'
                    ]
                };
            }
            return null;
        }
    },
    {
        beduerfnis: "Emotionale Regulation",
        icon: "🌈",
        check: function(data) {
            const emotionen = data.screening?.emotionen || {};
            const regulation = (emotionen.emotionsregulation || []).length;
            const wut = (data.screening?.verhalten?.opposition || []).includes('wutausbrueche');
            if (regulation >= 2 || wut) {
                return {
                    wichtigkeit: 'HOCH',
                    begruendung: 'Schwierigkeiten in der Emotionsregulation erfordern gezielte Unterstützung.',
                    umsetzung: [
                        'Co-Regulation anbieten (gemeinsam regulieren)',
                        'Gefühlsampel oder Emotionsthermometer einführen',
                        'Beruhigungsecke/Rückzugsort schaffen',
                        'Gefühle benennen und validieren',
                        'Regulationsstrategien üben (Atmen, Zählen, Bewegung)'
                    ]
                };
            }
            return null;
        }
    },
    {
        beduerfnis: "Selbstwirksamkeit & Kompetenzerleben",
        icon: "⭐",
        check: function(data) {
            const depr = (data.screening?.emotionen?.depression || []);
            const hasWertlos = depr.includes('wertlos');
            const hasRueckzug = depr.includes('rueckzug');
            const hauptproblem = data.screening?.aktuelle_symptomatik?.hauptproblem;
            if (hasWertlos || hasRueckzug || hauptproblem === 'lernen') {
                return {
                    wichtigkeit: 'MITTEL',
                    begruendung: 'Mangelndes Kompetenzerleben oder Wertlosigkeitsgefühle erfordern Erfolgserlebnisse.',
                    umsetzung: [
                        'Stärken aktiv hervorheben und nutzen',
                        'Aufgaben in kleine, bewältigbare Schritte teilen',
                        'Prozess statt Ergebnis loben',
                        'Verantwortung übertragen (Helferrolle)',
                        'Sichtbare Erfolge dokumentieren (Portfolio, Stickersystem)'
                    ]
                };
            }
            return null;
        }
    },
    {
        beduerfnis: "Soziale Einbindung",
        icon: "🤝",
        check: function(data) {
            const sozStufe = data.eldib?.sozialisation?.stufe || 3;
            const sozScreening = data.screening?.soziales || {};
            const isolation = (sozScreening.soziale_interaktion || []).includes('isolation');
            if (sozStufe <= 2 || isolation) {
                return {
                    wichtigkeit: 'MITTEL',
                    begruendung: 'Soziale Isolation oder niedrige soziale Kompetenz erfordern gezielte Unterstützung.',
                    umsetzung: [
                        'Kleingruppenarbeit mit ausgewählten Peers',
                        'Soziale Rollen übertragen',
                        'Gemeinsame Aktivitäten strukturieren',
                        'Sozialtraining/Gruppentherapie prüfen'
                    ]
                };
            }
            return null;
        }
    }
];

/**
 * Interventions-Templates basierend auf Problemtypen und ELDiB-Stufen
 */
const INTERVENTIONS_TEMPLATES = {
    verhalten_extern: {
        allgemein: [
            {
                kategorie: "Beziehung & Vertrauen",
                beschreibung: "Vor jeder Verhaltenskorrektur muss die Beziehung stehen.",
                massnahmen: [
                    "Tägliches kurzes 1:1-Gespräch (2 Min.)",
                    "5:1-Ratio: Fünf positive Interaktionen für jede Korrektur",
                    "Kind beim Namen ansprechen, Blickkontakt auf Augenhöhe",
                    "Interesse an dem zeigen, was das Kind beschäftigt"
                ]
            },
            {
                kategorie: "Klare Struktur & Regeln",
                beschreibung: "Wenige, aber konsequente Regeln.",
                massnahmen: [
                    "Maximal 3-5 Klassenregeln, positiv formuliert",
                    "Visueller Tagesplan mit Symbolen",
                    "Konsequenzen vorher besprechen (nicht als Drohung)",
                    "Übergänge ankündigen: '5 Minuten, dann räumen wir auf'"
                ]
            },
            {
                kategorie: "Deeskalation",
                beschreibung: "Eskalation verhindern, bevor sie passiert.",
                massnahmen: [
                    "Frühwarnzeichen erkennen und reagieren",
                    "Ruhig, leise und langsam sprechen",
                    "Wahlmöglichkeiten anbieten statt Befehle",
                    "Rückzugsort anbieten wenn Regulation nötig"
                ]
            }
        ],
        situationen: [
            { situation: "Kind verweigert eine Aufgabe", tuDas: ["Wahlmöglichkeit anbieten: 'Möchtest du mit A oder B anfangen?'", "Aufgabe in kleinere Schritte teilen", "Erst Beziehung: 'Ich sehe, das ist gerade schwer für dich'"], vermeide: ["Machtkampf eingehen", "Vor der Gruppe bloßstellen", "'Du MUSST das jetzt machen!'"] },
            { situation: "Kind wird wütend/aggressiv", tuDas: ["Ruhig bleiben, Stimme senken", "Sichere Distanz wahren", "Benennen: 'Du bist gerade sehr wütend'", "Rückzugsort anbieten"], vermeide: ["Laut werden", "Anfassen/Festhalten", "Logisch argumentieren in der Krise"] },
            { situation: "Kind stört den Unterricht", tuDas: ["Nonverbales Signal nutzen (vereinbart)", "Nähe herstellen (hingehen)", "Kurze klare Ansage: 'Bitte leise'", "Positive Aufgabe geben (Helferjob)"], vermeide: ["Ignorieren bis es eskaliert", "Vor der Klasse ermahnen", "Lange Diskussion starten"] },
            { situation: "Kind kommt nach Eskalation zurück", tuDas: ["Willkommen heißen ohne Vorwürfe", "Kurz besprechen: 'Was brauchst du?'", "Neustart ermöglichen", "Reparatur der Beziehung"], vermeide: ["'Na, wieder normal?'", "Sofort die Situation aufarbeiten", "Vor anderen ansprechen"] }
        ]
    },
    verhalten_intern: {
        allgemein: [
            {
                kategorie: "Sicherheit & Vertrauen",
                beschreibung: "Das Kind braucht emotionale Sicherheit als Grundlage.",
                massnahmen: [
                    "Täglicher freundlicher Kontakt, ohne Erwartungen",
                    "Vorhersagbarer, ruhiger Tagesablauf",
                    "Rückzugsmöglichkeit anbieten",
                    "Kleine Erfolgserlebnisse ermöglichen"
                ]
            },
            {
                kategorie: "Sanfte Aktivierung",
                beschreibung: "Behutsam Beteiligung fördern, ohne zu überfordern.",
                massnahmen: [
                    "Partnerarbeit mit vertrautem Kind",
                    "Schriftliche Beteiligung ermöglichen",
                    "Kleine Verantwortungen übertragen",
                    "Stärken sichtbar machen"
                ]
            }
        ],
        situationen: [
            { situation: "Kind zieht sich zurück/weint", tuDas: ["Leise ansprechen, Nähe anbieten", "Gefühl benennen: 'Du siehst traurig aus'", "Nicht zum Reden drängen", "Alternative anbieten: Malen, Schreiben"], vermeide: ["Vor der Gruppe ansprechen", "'Stell dich nicht so an'", "Ignorieren/Alleinlassen"] },
            { situation: "Kind beteiligt sich nicht", tuDas: ["Kleine Aufgabe zuweisen", "Partnerarbeit mit vertrautem Kind", "Schriftliche Alternative anbieten", "Nach der Stunde kurz nachfragen"], vermeide: ["Vor der Klasse aufrufen", "Öffentlich auf Beteiligung bestehen", "Als Faulheit interpretieren"] }
        ]
    },
    aufmerksamkeit: {
        allgemein: [
            {
                kategorie: "Umgebungsgestaltung",
                beschreibung: "Ablenkungen minimieren, Struktur maximieren.",
                massnahmen: [
                    "Sitzplatz vorne, nah bei Lehrkraft",
                    "Reizarmer Arbeitsplatz (Sichtschutz möglich)",
                    "Materialien vorbereiten und ordnen",
                    "Visuelle Hilfen (Checklisten, Timer)"
                ]
            },
            {
                kategorie: "Aufgabenstruktur",
                beschreibung: "Aufgaben mundgerecht gestalten.",
                massnahmen: [
                    "In kleine Schritte aufteilen",
                    "Klare Start-/Endpunkte setzen",
                    "Bewegungspausen einplanen",
                    "Belohnungssystem für Durchhalten"
                ]
            }
        ],
        situationen: [
            { situation: "Kind kann nicht stillsitzen", tuDas: ["Legitime Bewegungsmöglichkeiten schaffen", "Knetball/Fidget erlauben", "Bewegungspausen einplanen", "Helferjob (etwas holen/bringen)"], vermeide: ["Ständig ermahnen", "Stillsitzen erzwingen", "Bewegungsdrang als Ungezogenheit werten"] },
            { situation: "Kind vergisst/verliert Sachen", tuDas: ["Feste Plätze für alles", "Checkliste am Platz", "Abend-Routine: Packen checken", "Doppelmaterialien bereithalten"], vermeide: ["Schimpfen/Bestrafen", "'Wie kannst du SCHON WIEDER...'", "Als Absicht interpretieren"] }
        ]
    }
};

/**
 * Warnsignale-Template
 */
const WARNSIGNAL_TEMPLATES = {
    verhalten_extern: {
        guterTag: ["Kommt freundlich an", "Nimmt Blickkontakt auf", "Beginnt Aufgaben ohne Aufforderung", "Lacht und scherzt angemessen"],
        vorsicht: ["Angespannter Gesichtsausdruck", "Verweigert Begrüßung", "Provokative Bemerkungen", "Motorische Unruhe nimmt zu"],
        eskalation: ["Ballt die Fäuste", "Wird laut/schreit", "Wirft Gegenstände", "Bedroht andere"],
        notfallPlan: ["Ruhig bleiben, Stimme senken", "Andere Kinder in Sicherheit bringen", "Kind Raum geben, nicht bedrängen", "Unterstützung holen (Nachbarklasse, Schulleitung)", "Nachgespräch führen wenn Kind reguliert ist"]
    },
    verhalten_intern: {
        guterTag: ["Nimmt Blickkontakt auf", "Beteiligt sich an Aktivitäten", "Spricht mit anderen Kindern", "Zeigt Interesse"],
        vorsicht: ["Vermeidet Blickkontakt", "Zieht sich zurück", "Arbeitet nicht mit", "Wirkt abwesend"],
        eskalation: ["Weint", "Verweigert komplett", "Zeigt Zeichen von Selbstverletzung", "Dissoziiert (starrer Blick)"],
        notfallPlan: ["Leise ansprechen, Sicherheit vermitteln", "Nicht vor Gruppe ansprechen", "Rückzugsort anbieten", "Vertrauensperson hinzuziehen", "Bei Selbstverletzung: Sofort Schulleitung/Schulsozialarbeit informieren"]
    },
    aufmerksamkeit: {
        guterTag: ["Kann sich fokussieren", "Wartet auf Reihe", "Bleibt bei der Aufgabe", "Hört zu bei Anweisungen"],
        vorsicht: ["Zunehmende Unruhe", "Steht häufig auf", "Ist leicht ablenkbar", "Macht viele Fehler"],
        eskalation: ["Komplette Verweigerung", "Emotionaler Ausbruch", "Stört massiv", "Rennt aus dem Raum"],
        notfallPlan: ["Bewegungspause anbieten", "Aufgabe reduzieren/vereinfachen", "1:1-Begleitung wenn möglich", "Kurze Auszeit mit klarem Zeitrahmen"]
    }
};
