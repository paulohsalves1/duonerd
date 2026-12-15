import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { Track } from '../types';

const esc = (v: string) =>
  v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export async function exportTrackAsPrintableNotebook(track: Track) {
  const native = Capacitor.isNativePlatform();
  const printWindow = native ? null : window.open('', '_blank', 'width=850,height=900');
  if (!native && !printWindow) {
    alert('Permita pop-ups no navegador para gerar o Caderno de Estudos em PDF.');
    return;
  }

  const summaryHtml = esc(
    track.summary || 'Nenhum resumo gerado ainda para esta trilha.'
  ).replace(/\n/g, '<br/>');

  const questionsHtml = track.questions
    .map(
      (q, i) => `
      <div class="question">
        <div class="q-title">${i + 1}. ${esc(q.prompt)}</div>
        ${
          q.options && q.options.length > 0
            ? `<ul class="options">${q.options.map((o) => `<li>${esc(o)}</li>`).join('')}</ul>`
            : ''
        }
        <div class="answer"><strong>Resposta:</strong> ${esc(q.correctAnswer)}</div>
        ${q.explanation ? `<div class="exp">${esc(q.explanation)}</div>` : ''}
      </div>
    `
    )
    .join('');

  const html = `
    <!DOCTYPE html>
    <html lang="pt-BR">
      <head>
        <meta charset="UTF-8" />
        <title>Caderno DuoNerd - ${esc(track.title)}</title>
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
          <h1>${esc(track.title)}</h1>
          <div class="meta">${track.topics.length} tópicos • ${track.questions.length} conceitos • Criado por ${esc(track.createdBy)}</div>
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
  `;

  if (!printWindow) {
    const { uri } = await Filesystem.writeFile({
      path: 'caderno-duonerd.html',
      data: html,
      directory: Directory.Cache,
      encoding: Encoding.UTF8
    });
    await Share.share({ title: track.title, files: [uri] }).catch(() => {});
    return;
  }
  printWindow.document.write(html);
  printWindow.document.close();
}
