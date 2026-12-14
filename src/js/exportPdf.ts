import { Track } from '../types';

export function exportTrackAsPrintableNotebook(track: Track) {
  const printWindow = window.open('', '_blank', 'width=850,height=900');
  if (!printWindow) {
    alert('Permita pop-ups no navegador para gerar o Caderno de Estudos em PDF.');
    return;
  }

  const summaryHtml = (track.summary || 'Nenhum resumo gerado ainda para esta trilha.')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\n/g, '<br/>');

  const questionsHtml = track.questions
    .map(
      (q, i) => `
      <div class="question">
        <div class="q-title">${i + 1}. ${q.prompt}</div>
        ${
          q.options && q.options.length > 0
            ? `<ul class="options">${q.options.map((o) => `<li>${o}</li>`).join('')}</ul>`
            : ''
        }
        <div class="answer"><strong>Resposta:</strong> ${q.correctAnswer}</div>
        ${q.explanation ? `<div class="exp">${q.explanation}</div>` : ''}
      </div>
    `
    )
    .join('');

  printWindow.document.write(`
    <!DOCTYPE html>
    <html lang="pt-BR">
      <head>
        <meta charset="UTF-8" />
        <title>Caderno DuoNerd - ${track.title}</title>
        <style>
          body {
            font-family: 'Segoe UI', Arial, sans-serif;
            color: #1e293b;
            max-width: 760px;
            margin: 32px auto;
            padding: 0 20px;
            line-height: 1.55;
          }
          header {
            border-bottom: 3px solid #84cc16;
            padding-bottom: 12px;
            margin-bottom: 24px;
          }
          .badge {
            display: inline-block;
            background: #ecfccb;
            color: #3f6212;
            font-weight: 700;
            font-size: 11px;
            padding: 3px 8px;
            border-radius: 6px;
            text-transform: uppercase;
          }
          h1 { margin: 8px 0 4px; font-size: 22px; }
          .meta { font-size: 12px; color: #64748b; }
          h2 {
            font-size: 15px;
            text-transform: uppercase;
            letter-spacing: 0.05em;
            color: #334155;
            border-bottom: 1px solid #e2e8f0;
            padding-bottom: 6px;
            margin-top: 28px;
          }
          .summary-box {
            background: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 10px;
            padding: 16px;
            font-size: 13.5px;
          }
          .question {
            margin-bottom: 18px;
            padding-bottom: 14px;
            border-bottom: 1px dashed #cbd5e1;
            page-break-inside: avoid;
          }
          .q-title { font-weight: 700; font-size: 14px; margin-bottom: 6px; }
          .options { margin: 4px 0 8px 18px; font-size: 13px; color: #475569; }
          .answer { font-size: 13px; color: #15803d; }
          .exp { font-size: 12px; color: #64748b; margin-top: 3px; }
          @media print {
            body { margin: 0; }
          }
        </style>
      </head>
      <body>
        <header>
          <span class="badge">Caderno de Estudos DuoNerd</span>
          <h1>${track.title}</h1>
          <div class="meta">${track.topics.length} tópicos • ${track.questions.length} conceitos • Criado por ${track.createdBy}</div>
        </header>

        <h2>Resumo Inteligente</h2>
        <div class="summary-box">${summaryHtml}</div>

        <h2>Questões e Gabarito Comentado</h2>
        ${questionsHtml}

        <script>
          window.onload = () => { window.print(); };
        </script>
      </body>
    </html>
  `);
  printWindow.document.close();
}
