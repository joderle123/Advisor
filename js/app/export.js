/**
 * Export-Modul - Generiert Word-Dokument (.docx) der Bedienungsanleitung
 * Nutzt docx.js (UMD-Build über CDN)
 */

const ExportEngine = {

    exportToWord: function() {
        if (typeof docx === 'undefined') {
            alert('Export-Bibliothek wird geladen. Bitte versuchen Sie es erneut.');
            return;
        }

        const data = App.data;
        const s = data.synthesis;
        const name = data.stammdaten?.name || 'Kind';

        if (!s) {
            alert('Bitte führen Sie zuerst die Synthese durch (Schritt 3).');
            return;
        }

        const { Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell, WidthType, BorderStyle, AlignmentType } = docx;

        const children = [];

        // Title
        children.push(new Paragraph({
            children: [new TextRun({ text: `BEDIENUNGSANLEITUNG FÜR ${name.toUpperCase()}`, bold: true, size: 36, font: 'Calibri' })],
            alignment: AlignmentType.CENTER,
            spacing: { after: 200 }
        }));

        children.push(new Paragraph({
            children: [new TextRun({ text: `Erstellt am: ${new Date().toLocaleDateString('de-DE')}`, italics: true, color: '666666', size: 20 })],
            alignment: AlignmentType.CENTER,
            spacing: { after: 400 }
        }));

        // 1. Wer ist das Kind?
        children.push(this.heading('1. Wer ist ' + name + '?'));
        children.push(this.para(s.kind?.zusammenfassung || ''));
        if (s.kind?.staerken?.length > 0) {
            children.push(this.boldPara('Stärken: ' + s.kind.staerken.join(', ')));
        }
        if (s.kind?.herausforderungen?.length > 0) {
            children.push(this.boldPara('Herausforderungen: ' + s.kind.herausforderungen.join(', ')));
        }
        if (s.kind?.eldibProfil) {
            children.push(this.para(`ELDiB-Durchschnittsstufe: ${s.kind.eldibProfil.durchschnittsstufe} | Stärke: ${s.kind.eldibProfil.staerksterBereich} | Bedarf: ${s.kind.eldibProfil.schwachsterBereich}`));
        }
        children.push(this.spacer());

        // 2. Wie funktioniert das Kind?
        children.push(this.heading('2. Wie funktioniert ' + name + '?'));
        (s.entwicklung?.interpretation || []).forEach(i => children.push(this.bullet(i)));
        if (s.entwicklung?.ressourcen?.length > 0) {
            children.push(this.boldPara('Das kann ' + name + ' schon:'));
            s.entwicklung.ressourcen.slice(0, 8).forEach(r => children.push(this.bullet(r.keyword + ' (' + r.code + ')')));
        }
        if (s.entwicklung?.inArbeit?.length > 0) {
            children.push(this.boldPara('In Arbeit:'));
            s.entwicklung.inArbeit.slice(0, 6).forEach(i => children.push(this.bullet(i.keyword + ' (' + i.code + ')')));
        }
        children.push(this.spacer());

        // 3. Warum verhält sich das Kind so?
        children.push(this.heading('3. Warum verhält sich ' + name + ' so?'));
        (s.hypothesen || []).filter(h => h.konfidenz >= 30).forEach(h => {
            children.push(new Paragraph({
                children: [
                    new TextRun({ text: h.name, bold: true }),
                    new TextRun({ text: ` (${h.konfidenz}% Konfidenz)` })
                ],
                spacing: { before: 200 }
            }));
            h.evidenz.forEach(e => children.push(this.bullet(e)));
            if (h.gegenEvidenz?.length > 0) {
                children.push(new Paragraph({
                    children: [new TextRun({ text: 'Gegen-Evidenz: ', bold: true, italics: true }), new TextRun({ text: h.gegenEvidenz.join('; '), italics: true })]
                }));
            }
            children.push(this.para('Empfehlung: ' + h.empfehlung));
        });
        children.push(this.spacer());

        // 4. Was braucht das Kind?
        children.push(this.heading('4. Was braucht ' + name + '?'));
        (s.beduerfnisse || []).forEach(b => {
            children.push(this.boldPara(b.icon + ' ' + b.beduerfnis + ' (' + b.wichtigkeit + ')'));
            children.push(this.para(b.begruendung));
            b.umsetzung.forEach(u => children.push(this.bullet(u)));
        });
        children.push(this.spacer());

        // 5. So geht es mit dem Kind
        children.push(this.heading('5. So geht es mit ' + name));
        if (s.interventionen?.allgemein?.length > 0) {
            children.push(this.boldPara('Allgemeine Strategien:'));
            s.interventionen.allgemein.forEach(int => {
                children.push(this.boldPara(int.kategorie));
                if (int.beschreibung) children.push(this.para(int.beschreibung));
                int.massnahmen.forEach(m => children.push(this.bullet(m)));
            });
        }

        // Situations-Rezepte as table
        if (s.interventionen?.situationen?.length > 0) {
            children.push(this.boldPara('Situations-Rezepte:'));
            try {
                const table = new Table({
                    rows: [
                        new TableRow({
                            children: [
                                this.tableCell('Wenn...', true),
                                this.tableCell('Tu das', true),
                                this.tableCell('Vermeide', true)
                            ]
                        }),
                        ...s.interventionen.situationen.map(sit => new TableRow({
                            children: [
                                this.tableCell(sit.situation),
                                this.tableCell(Array.isArray(sit.tuDas) ? sit.tuDas.join('\n') : sit.tuDas),
                                this.tableCell(sit.vermeide?.join('\n') || '-')
                            ]
                        }))
                    ],
                    width: { size: 100, type: WidthType.PERCENTAGE }
                });
                children.push(table);
            } catch (e) {
                // Fallback: list format
                s.interventionen.situationen.forEach(sit => {
                    children.push(this.boldPara('Wenn: ' + sit.situation));
                    children.push(this.para('Tu das: ' + (Array.isArray(sit.tuDas) ? sit.tuDas.join('; ') : sit.tuDas)));
                    children.push(this.para('Vermeide: ' + (sit.vermeide?.join('; ') || '-')));
                });
            }
        }

        if (s.interventionen?.ichZiele?.length > 0) {
            children.push(this.boldPara('Ich-Ziele:'));
            s.interventionen.ichZiele.forEach(z => children.push(this.bullet('"' + z + '"')));
        }
        children.push(this.spacer());

        // 6. Lernziele
        children.push(this.heading('6. Lernziele'));
        (s.lernziele || []).forEach(z => {
            children.push(new Paragraph({
                children: [
                    new TextRun({ text: z.code + ': ', bold: true }),
                    new TextRun({ text: z.ziel })
                ]
            }));
            children.push(this.para('Maßnahme: ' + z.massnahme));
        });
        children.push(this.spacer());

        // 7. Warnsignale
        children.push(this.heading('7. Warnsignale & Notfallplan'));
        children.push(this.boldPara('🟢 Guter Tag:'));
        (s.warnsignale?.guterTag || []).forEach(w => children.push(this.bullet(w)));
        children.push(this.boldPara('🟡 Vorsicht:'));
        (s.warnsignale?.vorsicht || []).forEach(w => children.push(this.bullet(w)));
        children.push(this.boldPara('🔴 Eskalation:'));
        (s.warnsignale?.eskalation || []).forEach(w => children.push(this.bullet(w)));
        children.push(this.boldPara('Notfallplan:'));
        (s.warnsignale?.notfallPlan || []).forEach((n, i) => children.push(this.para((i + 1) + '. ' + n)));
        children.push(this.spacer());

        // 8. Empfehlungen
        children.push(this.heading('8. Empfehlungen & Kooperation'));
        (s.empfehlungen?.abklaerung || []).forEach(e => {
            children.push(new Paragraph({
                children: [
                    new TextRun({ text: `[${e.dringlichkeit}] `, bold: true, color: e.dringlichkeit === 'SOFORT' ? 'FF0000' : 'FF8800' }),
                    new TextRun({ text: e.text })
                ]
            }));
            children.push(this.para('Grund: ' + e.grund));
        });

        // Footer
        children.push(this.spacer());
        children.push(new Paragraph({
            children: [new TextRun({ text: 'Erstellt mit CDSE 2.0 - Klinisch-Pädagogisches Diagnostik-System', italics: true, color: '999999', size: 16 })],
            alignment: AlignmentType.CENTER
        }));

        // Build document
        const doc = new Document({
            sections: [{ properties: {}, children }]
        });

        Packer.toBlob(doc).then(blob => {
            saveAs(blob, `Bedienungsanleitung_${name.replace(/\s+/g, '_')}.docx`);
        }).catch(err => {
            console.error('Export error:', err);
            alert('Fehler beim Export. Bitte versuchen Sie es erneut.');
        });
    },

    // Helper methods
    heading: function(text) {
        return new docx.Paragraph({
            children: [new docx.TextRun({ text, bold: true, size: 28, font: 'Calibri' })],
            spacing: { before: 400, after: 200 },
            border: { bottom: { color: '6366F1', size: 6, style: docx.BorderStyle.SINGLE } }
        });
    },

    para: function(text) {
        return new docx.Paragraph({
            children: [new docx.TextRun({ text: text || '', size: 22 })],
            spacing: { after: 100 }
        });
    },

    boldPara: function(text) {
        return new docx.Paragraph({
            children: [new docx.TextRun({ text, bold: true, size: 22 })],
            spacing: { before: 200, after: 100 }
        });
    },

    bullet: function(text) {
        return new docx.Paragraph({
            children: [new docx.TextRun({ text: '• ' + text, size: 22 })],
            spacing: { after: 50 },
            indent: { left: 360 }
        });
    },

    spacer: function() {
        return new docx.Paragraph({ text: '', spacing: { after: 200 } });
    },

    tableCell: function(text, isHeader) {
        return new docx.TableCell({
            children: [new docx.Paragraph({
                children: [new docx.TextRun({ text: text || '', bold: !!isHeader, size: 20 })],
                spacing: { after: 50 }
            })],
            width: { size: 33, type: docx.WidthType.PERCENTAGE }
        });
    }
};
