/**
 * CDSE 2.0 - Hauptanwendungs-Controller
 * Verwaltet: Navigation, State, Datenerfassung, Modal-System, Rendering
 */

const App = {
    currentStep: 1,
    totalSteps: 4,

    data: {
        stammdaten: {},
        screening: { aktuelle_symptomatik: {} },
        eldib: {
            verhalten: { stufe: 2, items: [] },
            kommunikation: { stufe: 2, items: [] },
            sozialisation: { stufe: 2, items: [] },
            kognition: { stufe: 3, items: [] }
        },
        verhaltensanalyse: {},
        synthesis: null
    },

    // =========================================
    // INITIALIZATION
    // =========================================
    init: function() {
        this.loadFromStorage();
        this.renderStep(1);
        this.updateChildIndicator();
        this.updateProgress();
        this.bindGlobalEvents();
    },

    bindGlobalEvents: function() {
        // Close modal on overlay click
        document.getElementById('modal-overlay').addEventListener('click', function(e) {
            if (e.target === this) App.closeModal();
        });

        // Keyboard navigation
        document.addEventListener('keydown', function(e) {
            if (e.key === 'Escape') App.closeModal();
        });
    },

    // =========================================
    // NAVIGATION
    // =========================================
    goToStep: function(step) {
        if (step < 1 || step > this.totalSteps) return;

        // Save current step data first
        this.collectCurrentStepData();
        this.saveToStorage();

        this.currentStep = step;

        // Update step panels
        document.querySelectorAll('.step-panel').forEach(p => p.classList.remove('active'));
        const panel = document.getElementById('step-' + step);
        if (panel) panel.classList.add('active');

        // Update sidebar nav
        document.querySelectorAll('.step-item').forEach(item => {
            item.classList.remove('active');
            if (parseInt(item.dataset.step) < step) item.classList.add('completed');
            else item.classList.remove('completed');
        });
        const activeItem = document.querySelector('.step-item[data-step="' + step + '"]');
        if (activeItem) activeItem.classList.add('active');

        // Update header
        const titles = [
            { title: '1. Kind erfassen', subtitle: 'Stammdaten, Vorstellungsgrund & ELDiB-Profil' },
            { title: '2. Beobachten & Einschätzen', subtitle: 'Klinisches Screening & Verhaltensanalyse' },
            { title: '3. Synthese', subtitle: 'Hypothesen & Gesamtbild' },
            { title: '4. Bedienungsanleitung', subtitle: 'Handlungsleitfaden & Export' }
        ];
        document.getElementById('header-title').textContent = titles[step - 1].title;
        document.getElementById('header-subtitle').textContent = titles[step - 1].subtitle;

        // Update nav buttons
        document.getElementById('btn-prev').disabled = step === 1;
        const btnNext = document.getElementById('btn-next');
        btnNext.innerHTML = step === this.totalSteps ? 'Fertig ✓' : 'Weiter →';

        this.updateProgress();

        // Auto-actions per step
        if (step === 3) this.runSynthesis();
        if (step === 4) this.renderBedienungsanleitung();
    },

    nextStep: function() {
        if (this.currentStep < this.totalSteps) {
            this.goToStep(this.currentStep + 1);
        }
    },

    prevStep: function() {
        if (this.currentStep > 1) {
            this.goToStep(this.currentStep - 1);
        }
    },

    updateProgress: function() {
        const progress = Math.round(((this.currentStep - 1) / (this.totalSteps - 1)) * 100);
        const el = document.getElementById('progress-percent');
        const fill = document.getElementById('progress-fill');
        if (el) el.textContent = progress + '%';
        if (fill) fill.style.width = progress + '%';
    },

    // =========================================
    // DATA COLLECTION
    // =========================================
    collectCurrentStepData: function() {
        if (this.currentStep === 1) {
            this.data.stammdaten = {
                name: (document.getElementById('input-name') || {}).value || this.data.stammdaten.name || '',
                alter: (document.getElementById('input-alter') || {}).value || this.data.stammdaten.alter || '',
                klasse: (document.getElementById('input-klasse') || {}).value || this.data.stammdaten.klasse || '',
                schule: (document.getElementById('input-schule') || {}).value || this.data.stammdaten.schule || ''
            };
        }
        if (this.currentStep === 2) {
            const abc = {
                antecedent: (document.getElementById('abc-antecedent') || {}).value || '',
                behavior: (document.getElementById('abc-behavior') || {}).value || '',
                consequence: (document.getElementById('abc-consequence') || {}).value || '',
                funktion: this.data.verhaltensanalyse?.funktion || ''
            };
            this.data.verhaltensanalyse = abc;
        }
    },

    selectOption: function(element, field, group) {
        const container = element.parentElement;
        // Single select: deselect others
        container.querySelectorAll('.option-card').forEach(c => c.classList.remove('selected'));
        element.classList.toggle('selected');

        const value = element.dataset.value;

        if (group === 'stammdaten') {
            this.data.screening.aktuelle_symptomatik[field] = value;
        } else if (group === 'funktion') {
            this.data.verhaltensanalyse.funktion = value;
        }
        this.saveToStorage();
    },

    // =========================================
    // ELDiB MANAGEMENT
    // =========================================
    setELDiBStufe: function(bereich, stufe) {
        this.data.eldib[bereich].stufe = parseInt(stufe);

        // Update visual bar
        const bar = document.getElementById('eldib-bar-' + this.getBereichCode(bereich));
        const label = document.getElementById('eldib-stufe-' + this.getBereichCode(bereich));
        if (bar) bar.style.height = (stufe * 20) + '%';
        if (label) label.textContent = 'Stufe ' + stufe;

        this.saveToStorage();
    },

    getBereichCode: function(bereich) {
        return { verhalten: 'v', kommunikation: 'k', sozialisation: 'soz', kognition: 'kog' }[bereich] || bereich;
    },

    openELDiBDetail: function(bereich) {
        const bereichData = ELDIB_DATA[bereich];
        if (!bereichData) return;

        const stufe = this.data.eldib[bereich].stufe || 2;
        const existingItems = this.data.eldib[bereich].items || [];
        const colors = { verhalten: '#EF4444', kommunikation: '#3B82F6', sozialisation: '#10B981', kognition: '#F59E0B' };

        let html = '<div class="eldib-detail-modal">';

        // Stufen-Selector
        html += '<div class="form-group"><label class="form-label">Aktuelle Entwicklungsstufe</label>';
        html += '<div class="stufen-selector">';
        for (let s = 1; s <= 5; s++) {
            html += `<button class="stufe-btn ${s === stufe ? 'active' : ''}" onclick="App.setELDiBStufe('${bereich}', ${s}); App.openELDiBDetail('${bereich}');" style="${s === stufe ? 'background:' + colors[bereich] + ';color:white;' : ''}">${s}</button>`;
        }
        html += '</div></div>';

        // Items der aktuellen Stufe und der darunter
        const stufenToShow = [stufe];
        if (stufe > 1) stufenToShow.unshift(stufe - 1);

        stufenToShow.forEach(s => {
            const stufeData = bereichData.stufen[s];
            if (!stufeData) return;

            html += `<div class="eldib-stufe-section">`;
            html += `<h4 style="color:${colors[bereich]};margin-bottom:12px;">${stufeData.name}</h4>`;

            stufeData.items.forEach(item => {
                const existing = existingItems.find(i => i.code === item.code);
                const status = existing?.status || '';

                html += `<div class="eldib-item" data-code="${item.code}">`;
                html += `<div class="eldib-item-header">`;
                html += `<span class="eldib-item-code" style="background:${colors[bereich]}">${item.code}</span>`;
                html += `<span class="eldib-item-keyword">${item.keyword}</span>`;
                html += `</div>`;
                html += `<div class="eldib-item-desc">${item.description}</div>`;
                html += `<div class="eldib-item-status">`;
                html += `<button class="status-btn ${status === 'erreicht' ? 'active-green' : ''}" onclick="App.setItemStatus('${bereich}','${item.code}','erreicht',this)">✓ Erreicht</button>`;
                html += `<button class="status-btn ${status === 'in_arbeit' ? 'active-yellow' : ''}" onclick="App.setItemStatus('${bereich}','${item.code}','in_arbeit',this)">⟳ In Arbeit</button>`;
                html += `<button class="status-btn ${status === 'nicht_erreicht' ? 'active-red' : ''}" onclick="App.setItemStatus('${bereich}','${item.code}','nicht_erreicht',this)">✗ Nicht erreicht</button>`;
                html += `</div>`;
                html += `</div>`;
            });

            html += '</div>';
        });

        html += '</div>';

        this.openModal(`ELDiB: ${bereichData.name}`, html);
    },

    setItemStatus: function(bereich, code, status, btn) {
        // Find or create item
        let items = this.data.eldib[bereich].items;
        let item = items.find(i => i.code === code);

        // Toggle off if clicking same status
        if (item && item.status === status) {
            items = items.filter(i => i.code !== code);
            this.data.eldib[bereich].items = items;
        } else {
            // Get item data from ELDIB_DATA
            let itemData = {};
            const bereichData = ELDIB_DATA[bereich];
            if (bereichData) {
                Object.values(bereichData.stufen).forEach(stufe => {
                    const found = stufe.items.find(i => i.code === code);
                    if (found) itemData = found;
                });
            }

            if (item) {
                item.status = status;
            } else {
                items.push({
                    code: code,
                    status: status,
                    keyword: itemData.keyword || code,
                    zielformulierungen: itemData.zielformulierungen || []
                });
            }
        }

        // Update button styles
        const container = btn.parentElement;
        container.querySelectorAll('.status-btn').forEach(b => {
            b.className = 'status-btn';
        });
        if (this.data.eldib[bereich].items.find(i => i.code === code)) {
            btn.classList.add('active-' + (status === 'erreicht' ? 'green' : status === 'in_arbeit' ? 'yellow' : 'red'));
        }

        this.saveToStorage();
    },

    // =========================================
    // SCREENING MODULE
    // =========================================
    openScreeningModule: function(moduleKey) {
        const modul = SCREENING_DATA[moduleKey];
        if (!modul) return;

        const existingData = this.data.screening[moduleKey] || {};
        let html = '<div class="screening-module">';

        modul.fragen.forEach(frage => {
            html += `<div class="screening-frage">`;
            html += `<h4>${frage.text}</h4>`;

            if (frage.typ === 'multi') {
                html += `<div class="checklist" data-question="${frage.id}">`;
                frage.optionen.forEach(opt => {
                    const checked = (existingData[frage.id] || []).includes(opt.value);
                    html += `<div class="checklist-item ${checked ? 'checked' : ''}" data-value="${opt.value}" onclick="this.classList.toggle('checked')">`;
                    html += `<div class="check-box">${checked ? '✓' : ''}</div>`;
                    html += `<span>${opt.label}</span>`;
                    html += `</div>`;
                });
                html += '</div>';
            } else {
                html += `<div class="options-grid" data-question="${frage.id}" data-type="single">`;
                frage.optionen.forEach(opt => {
                    const selected = existingData[frage.id] === opt.value;
                    html += `<div class="option-card ${selected ? 'selected' : ''}" data-value="${opt.value}" onclick="App.selectModalOption(this)">`;
                    if (opt.icon) html += `<div class="option-icon">${opt.icon}</div>`;
                    html += `<div class="option-content">`;
                    html += `<div class="option-title">${opt.label}</div>`;
                    if (opt.desc) html += `<div class="option-desc">${opt.desc}</div>`;
                    html += '</div>';
                    html += `<div class="option-checkbox">✓</div>`;
                    html += '</div>';
                });
                html += '</div>';
            }
            html += '</div>';
        });

        html += '</div>';
        this.openModal(modul.name, html, () => this.saveScreeningModule(moduleKey));
    },

    selectModalOption: function(el) {
        const grid = el.parentElement;
        grid.querySelectorAll('.option-card').forEach(c => c.classList.remove('selected'));
        el.classList.add('selected');
    },

    saveScreeningModule: function(moduleKey) {
        const modalBody = document.getElementById('modal-body');
        this.data.screening[moduleKey] = this.data.screening[moduleKey] || {};

        // Multi-select (checklists)
        modalBody.querySelectorAll('.checklist').forEach(checklist => {
            const question = checklist.dataset.question;
            const values = [];
            checklist.querySelectorAll('.checklist-item.checked').forEach(item => {
                values.push(item.dataset.value);
            });
            this.data.screening[moduleKey][question] = values;
        });

        // Single-select
        modalBody.querySelectorAll('.options-grid[data-type="single"]').forEach(grid => {
            const question = grid.dataset.question;
            const selected = grid.querySelector('.option-card.selected');
            if (selected) {
                this.data.screening[moduleKey][question] = selected.dataset.value;
            }
        });

        this.saveToStorage();
        this.updateScreeningStatus(moduleKey);
    },

    updateScreeningStatus: function(moduleKey) {
        const card = document.querySelector('.module-card[data-module="' + moduleKey + '"]');
        if (!card) return;

        const hasData = this.data.screening[moduleKey] && Object.keys(this.data.screening[moduleKey]).length > 0;
        const statusEl = card.querySelector('.module-status');

        if (hasData) {
            // Evaluate ampel if possible
            const modul = SCREENING_DATA[moduleKey];
            if (modul?.auswertung) {
                const result = modul.auswertung(this.data.screening[moduleKey]);
                statusEl.textContent = result.text;
                statusEl.className = 'module-status ampel-' + result.ampel;
            } else {
                statusEl.textContent = '✓ Ausgefüllt';
                statusEl.className = 'module-status ampel-gruen';
            }
            card.classList.add('completed');
        }
    },

    // =========================================
    // SYNTHESIS
    // =========================================
    runSynthesis: function() {
        this.collectCurrentStepData();
        this.data.synthesis = SynthesisEngine.synthesize(this.data);
        this.renderSynthesisResults();
    },

    renderSynthesisResults: function() {
        const s = this.data.synthesis;
        if (!s) return;

        const container = document.getElementById('synthesis-content');
        if (!container) return;

        const name = this.data.stammdaten?.name || 'Kind';

        // Screening Ampeln
        let ampelHtml = '<div class="ampel-grid">';
        const moduleNames = {
            aufmerksamkeit: 'Aufmerksamkeit', emotionen: 'Emotionen',
            soziales: 'Soziales', verhalten: 'Verhalten',
            entwicklung: 'Entwicklung', familie: 'Familie',
            trauma: 'Trauma', ressourcen: 'Ressourcen'
        };

        Object.entries(s.screeningAmpeln || {}).forEach(([key, result]) => {
            ampelHtml += `<div class="ampel-item ampel-bg-${result.ampel}">`;
            ampelHtml += `<div class="ampel-dot ampel-${result.ampel}"></div>`;
            ampelHtml += `<div class="ampel-label">${moduleNames[key] || key}</div>`;
            ampelHtml += `<div class="ampel-text">${result.text}</div>`;
            ampelHtml += '</div>';
        });
        ampelHtml += '</div>';

        // Hypothesen
        let hypHtml = '';
        if (s.hypothesen && s.hypothesen.length > 0) {
            s.hypothesen.forEach(h => {
                const level = h.konfidenz >= 60 ? 'high' : h.konfidenz >= 40 ? 'medium' : 'low';
                hypHtml += `<div class="hypothesis-card hyp-${level}">`;
                hypHtml += `<div class="hyp-header"><span class="hyp-name">${h.name}</span>`;
                hypHtml += `<span class="hyp-conf conf-${level}">${h.konfidenz}%</span></div>`;
                hypHtml += `<div class="hyp-body">`;
                hypHtml += `<div class="hyp-section"><strong>Evidenz:</strong><ul>${h.evidenz.map(e => '<li>' + e + '</li>').join('')}</ul></div>`;
                if (h.gegenEvidenz.length > 0) {
                    hypHtml += `<div class="hyp-section"><strong>Gegen-Evidenz:</strong><ul>${h.gegenEvidenz.map(e => '<li>' + e + '</li>').join('')}</ul></div>`;
                }
                hypHtml += `<div class="hyp-empfehlung"><strong>Empfehlung:</strong> ${h.empfehlung}</div>`;
                hypHtml += '</div></div>';
            });
        } else {
            hypHtml = '<div class="empty-hint">Füllen Sie mehr Screening-Module aus, um Hypothesen zu generieren.</div>';
        }

        // Bedürfnisse
        let bedHtml = '';
        if (s.beduerfnisse && s.beduerfnisse.length > 0) {
            s.beduerfnisse.forEach(b => {
                bedHtml += `<div class="need-card">`;
                bedHtml += `<div class="need-header"><span class="need-icon">${b.icon}</span>`;
                bedHtml += `<span class="need-name">${b.beduerfnis}</span>`;
                bedHtml += `<span class="need-prio prio-${b.wichtigkeit.toLowerCase()}">${b.wichtigkeit}</span></div>`;
                bedHtml += `<div class="need-reason">${b.begruendung}</div>`;
                bedHtml += `<ul class="need-actions">${b.umsetzung.map(u => '<li>' + u + '</li>').join('')}</ul>`;
                bedHtml += '</div>';
            });
        }

        container.innerHTML = `
            <div class="synth-section">
                <h3>Screening-Ergebnisse</h3>
                ${ampelHtml}
            </div>
            <div class="synth-section">
                <h3>Klinische Hypothesen</h3>
                ${hypHtml}
            </div>
            <div class="synth-section">
                <h3>Identifizierte Bedürfnisse</h3>
                ${bedHtml}
            </div>
        `;
    },

    // =========================================
    // BEDIENUNGSANLEITUNG
    // =========================================
    renderBedienungsanleitung: function() {
        if (!this.data.synthesis) this.runSynthesis();

        const container = document.getElementById('bedienungsanleitung-content');
        if (!container) return;

        const s = this.data.synthesis;
        const name = this.data.stammdaten?.name || 'Kind';

        if (!s) {
            container.innerHTML = '<div class="empty-hint">Bitte füllen Sie zuerst die vorherigen Schritte aus.</div>';
            return;
        }

        const topHypothese = s.hypothesen?.find(h => h.konfidenz >= 40);

        let html = `
        <div class="ba-content">
            <!-- Quick Reference -->
            <div class="ba-quickref">
                <h3>Auf einen Blick</h3>
                <div class="quickref-grid">
                    <div class="quickref-item">
                        <div class="quickref-label">Hauptherausforderung</div>
                        <div class="quickref-value">${s.kind?.herausforderungen?.[0] || 'Nicht definiert'}</div>
                    </div>
                    <div class="quickref-item">
                        <div class="quickref-label">Wichtigste Stärke</div>
                        <div class="quickref-value">${s.kind?.staerken?.[0] || 'Nicht definiert'}</div>
                    </div>
                    <div class="quickref-item">
                        <div class="quickref-label">ELDiB-Stufe</div>
                        <div class="quickref-value">Durchschnitt ${s.kind?.eldibProfil?.durchschnittsstufe || '-'}</div>
                    </div>
                    <div class="quickref-item">
                        <div class="quickref-label">Verdacht auf</div>
                        <div class="quickref-value">${topHypothese ? topHypothese.name.split('(')[0].trim() + ' (' + topHypothese.konfidenz + '%)' : 'Keine klare Hypothese'}</div>
                    </div>
                </div>
            </div>

            <!-- 1. Wer ist das Kind? -->
            <div class="ba-section">
                <h4>1. Wer ist ${name}?</h4>
                <p>${s.kind?.zusammenfassung || ''}</p>
                ${s.kind?.staerken?.length > 0 ? '<p><strong>Stärken:</strong> ' + s.kind.staerken.join(', ') + '</p>' : ''}
                ${s.kind?.herausforderungen?.length > 0 ? '<p><strong>Herausforderungen:</strong> ' + s.kind.herausforderungen.join(', ') + '</p>' : ''}
            </div>

            <!-- 2. Wie funktioniert das Kind? -->
            <div class="ba-section">
                <h4>2. Wie funktioniert ${name}?</h4>
                ${s.entwicklung?.interpretation?.map(i => '<p>• ' + i + '</p>').join('') || '<p>Keine Daten.</p>'}

                ${s.entwicklung?.ressourcen?.length > 0 ? `
                    <div class="ba-box ba-box-green">
                        <strong>Das kann ${name} schon:</strong>
                        <div class="ba-items">${s.entwicklung.ressourcen.slice(0, 8).map(r => '<span class="ba-tag tag-green">' + r.keyword + ' (' + r.code + ')</span>').join('')}</div>
                    </div>` : ''}

                ${s.entwicklung?.inArbeit?.length > 0 ? `
                    <div class="ba-box ba-box-blue">
                        <strong>In Arbeit:</strong>
                        <div class="ba-items">${s.entwicklung.inArbeit.slice(0, 6).map(i => '<span class="ba-tag tag-blue">' + i.keyword + ' (' + i.code + ')</span>').join('')}</div>
                    </div>` : ''}
            </div>

            <!-- 3. Warum verhält sich das Kind so? -->
            <div class="ba-section">
                <h4>3. Warum verhält sich ${name} so?</h4>
                ${s.hypothesen?.filter(h => h.konfidenz >= 30).map(h => `
                    <div class="ba-hypothesis">
                        <strong>${h.name}</strong> <span class="hyp-conf conf-${h.konfidenz >= 60 ? 'high' : h.konfidenz >= 40 ? 'medium' : 'low'}">${h.konfidenz}%</span>
                        <ul>${h.evidenz.map(e => '<li>' + e + '</li>').join('')}</ul>
                    </div>
                `).join('') || '<p>Keine Hypothesen mit ausreichender Konfidenz.</p>'}
            </div>

            <!-- 4. Was braucht das Kind? -->
            <div class="ba-section">
                <h4>4. Was braucht ${name}?</h4>
                ${s.beduerfnisse?.map(b => `
                    <div class="ba-need">
                        <strong>${b.icon} ${b.beduerfnis}</strong> <span class="need-prio prio-${b.wichtigkeit.toLowerCase()}">${b.wichtigkeit}</span>
                        <p class="ba-muted">${b.begruendung}</p>
                        <ul>${b.umsetzung.map(u => '<li>' + u + '</li>').join('')}</ul>
                    </div>
                `).join('') || '<p>Keine Bedürfnisse identifiziert.</p>'}
            </div>

            <!-- 5. So geht es mit dem Kind -->
            <div class="ba-section">
                <h4>5. So geht es mit ${name}</h4>

                ${s.interventionen?.allgemein?.length > 0 ? `
                    <h5>Allgemeine Strategien</h5>
                    ${s.interventionen.allgemein.map(int => `
                        <div class="ba-strategy">
                            <strong>${int.kategorie}</strong>
                            ${int.beschreibung ? '<p class="ba-muted">' + int.beschreibung + '</p>' : ''}
                            <ul>${int.massnahmen.map(m => '<li>' + m + '</li>').join('')}</ul>
                        </div>
                    `).join('')}` : ''}

                ${s.interventionen?.situationen?.length > 0 ? `
                    <h5>Situations-Rezepte</h5>
                    <table class="sit-table">
                        <thead><tr><th>Wenn...</th><th class="col-do">Tu das</th><th class="col-avoid">Vermeide</th></tr></thead>
                        <tbody>
                            ${s.interventionen.situationen.map(sit => `
                                <tr>
                                    <td>${sit.situation}</td>
                                    <td class="col-do">${Array.isArray(sit.tuDas) ? sit.tuDas.join('<br>') : sit.tuDas}</td>
                                    <td class="col-avoid">${sit.vermeide?.join('<br>') || '-'}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>` : ''}

                ${s.interventionen?.ichZiele?.length > 0 ? `
                    <h5>Mögliche Ich-Ziele</h5>
                    <div class="ich-ziele">${s.interventionen.ichZiele.map(z => '<div class="ich-ziel">"' + z + '"</div>').join('')}</div>` : ''}
            </div>

            <!-- 6. Lernziele -->
            <div class="ba-section">
                <h4>6. Lernziele</h4>
                ${s.lernziele?.length > 0 ? s.lernziele.map(z => `
                    <div class="ba-goal">
                        <span class="goal-code">${z.code}</span>
                        <div class="goal-body">
                            <div class="goal-text">${z.ziel}</div>
                            <div class="goal-measure">Maßnahme: ${z.massnahme}</div>
                        </div>
                    </div>
                `).join('') : '<p>Keine Lernziele definiert.</p>'}
            </div>

            <!-- 7. Warnsignale & Notfallplan -->
            <div class="ba-section">
                <h4>7. Warnsignale & Notfallplan</h4>
                <div class="warn-grid">
                    <div class="warn-card warn-green">
                        <strong>🟢 Guter Tag</strong>
                        <ul>${(s.warnsignale?.guterTag || []).map(w => '<li>' + w + '</li>').join('')}</ul>
                    </div>
                    <div class="warn-card warn-yellow">
                        <strong>🟡 Vorsicht</strong>
                        <ul>${(s.warnsignale?.vorsicht || []).map(w => '<li>' + w + '</li>').join('')}</ul>
                    </div>
                    <div class="warn-card warn-red">
                        <strong>🔴 Eskalation</strong>
                        <ul>${(s.warnsignale?.eskalation || []).map(w => '<li>' + w + '</li>').join('')}</ul>
                    </div>
                </div>
                <div class="notfall-plan">
                    <strong>Notfallplan:</strong>
                    <ol>${(s.warnsignale?.notfallPlan || []).map(n => '<li>' + n + '</li>').join('')}</ol>
                </div>
            </div>

            <!-- 8. Empfehlungen -->
            <div class="ba-section">
                <h4>8. Empfehlungen & Kooperation</h4>
                ${s.empfehlungen?.abklaerung?.map(e => `
                    <div class="ba-alert ${e.dringlichkeit === 'SOFORT' ? 'alert-danger' : 'alert-warning'}">
                        <span class="alert-badge">${e.dringlichkeit}</span>
                        <div>
                            <strong>${e.text}</strong>
                            <p class="ba-muted">Grund: ${e.grund}</p>
                        </div>
                    </div>
                `).join('') || '<p>Keine spezifischen Empfehlungen.</p>'}
            </div>
        </div>`;

        container.innerHTML = html;
    },

    // =========================================
    // MODAL SYSTEM
    // =========================================
    currentModalSave: null,

    openModal: function(title, content, onSave) {
        document.getElementById('modal-title').textContent = title;
        document.getElementById('modal-body').innerHTML = content;
        document.getElementById('modal-overlay').classList.add('active');
        this.currentModalSave = onSave || null;
    },

    closeModal: function() {
        document.getElementById('modal-overlay').classList.remove('active');
        this.currentModalSave = null;
    },

    saveModal: function() {
        if (this.currentModalSave) this.currentModalSave();
        this.closeModal();
    },

    // =========================================
    // PERSISTENCE
    // =========================================
    saveToStorage: function() {
        try {
            localStorage.setItem('cdse2_data', JSON.stringify(this.data));
        } catch (e) { console.error('Save error:', e); }
    },

    loadFromStorage: function() {
        try {
            const saved = localStorage.getItem('cdse2_data');
            if (saved) {
                const parsed = JSON.parse(saved);
                // Merge with defaults to ensure all keys exist
                this.data = {
                    ...this.data,
                    ...parsed,
                    eldib: { ...this.data.eldib, ...(parsed.eldib || {}) },
                    screening: { ...this.data.screening, ...(parsed.screening || {}) }
                };
            }
        } catch (e) { console.error('Load error:', e); }
    },

    resetData: function() {
        if (confirm('Alle Daten löschen? Dies kann nicht rückgängig gemacht werden.')) {
            localStorage.removeItem('cdse2_data');
            location.reload();
        }
    },

    // =========================================
    // CHILD INDICATOR
    // =========================================
    updateChildIndicator: function() {
        const name = this.data.stammdaten?.name;
        const alter = this.data.stammdaten?.alter;
        const indicator = document.getElementById('child-indicator');
        if (name && indicator) {
            indicator.style.display = 'flex';
            document.getElementById('child-name').textContent = name;
            document.getElementById('child-info').textContent = alter ? alter + ' Jahre' : '';
        }
    },

    // =========================================
    // RENDER STEP (restore saved data to form)
    // =========================================
    renderStep: function(step) {
        // Restore step 1 form fields
        if (step === 1) {
            const sd = this.data.stammdaten;
            const nameEl = document.getElementById('input-name');
            const alterEl = document.getElementById('input-alter');
            const klasseEl = document.getElementById('input-klasse');
            const schuleEl = document.getElementById('input-schule');
            if (nameEl && sd.name) nameEl.value = sd.name;
            if (alterEl && sd.alter) alterEl.value = sd.alter;
            if (klasseEl && sd.klasse) klasseEl.value = sd.klasse;
            if (schuleEl && sd.schule) schuleEl.value = sd.schule;

            // Restore selections
            const hp = this.data.screening?.aktuelle_symptomatik?.hauptproblem;
            if (hp) {
                const card = document.querySelector('#hauptproblem-options .option-card[data-value="' + hp + '"]');
                if (card) card.classList.add('selected');
            }
            const sb = this.data.screening?.aktuelle_symptomatik?.symptom_beginn;
            if (sb) {
                const card = document.querySelector('#beginn-options .option-card[data-value="' + sb + '"]');
                if (card) card.classList.add('selected');
            }
            const sg = this.data.screening?.aktuelle_symptomatik?.schweregrad;
            if (sg) {
                const card = document.querySelector('#schweregrad-options .option-card[data-value="' + sg + '"]');
                if (card) card.classList.add('selected');
            }

            // Restore ELDiB bars
            ['verhalten', 'kommunikation', 'sozialisation', 'kognition'].forEach(b => {
                const stufe = this.data.eldib[b]?.stufe || 2;
                const code = this.getBereichCode(b);
                const bar = document.getElementById('eldib-bar-' + code);
                const label = document.getElementById('eldib-stufe-' + code);
                if (bar) bar.style.height = (stufe * 20) + '%';
                if (label) label.textContent = 'Stufe ' + stufe;
            });
        }

        // Restore step 2 ABC
        if (step === 2) {
            const abc = this.data.verhaltensanalyse;
            if (abc) {
                const a = document.getElementById('abc-antecedent');
                const b = document.getElementById('abc-behavior');
                const c = document.getElementById('abc-consequence');
                if (a && abc.antecedent) a.value = abc.antecedent;
                if (b && abc.behavior) b.value = abc.behavior;
                if (c && abc.consequence) c.value = abc.consequence;
            }
        }

        // Refresh screening module statuses
        if (step === 2) {
            Object.keys(SCREENING_DATA).forEach(key => {
                this.updateScreeningStatus(key);
            });
        }
    }
};

// Initialize when DOM ready
document.addEventListener('DOMContentLoaded', function() {
    App.init();
});
