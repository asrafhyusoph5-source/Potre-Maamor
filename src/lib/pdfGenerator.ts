export function downloadCulturalDocument(filename: string, title: string, sections: Array<{ heading: string; body: string }>) {
  const htmlContent = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${title} — Potre Maamor</title>
  <style>
    body { font-family: Georgia, serif; max-width: 720px; margin: 48px auto; padding: 0 24px; color: #2A070C; background: #FBF4E4; line-height: 1.7; }
    h1 { color: #8B0F1F; border-bottom: 2px solid #D4A437; padding-bottom: 12px; }
    h2 { color: #4A0A12; margin-top: 28px; }
    .kicker { font-family: sans-serif; font-size: 12px; letter-spacing: 0.14em; text-transform: uppercase; color: #8B0F1F; }
    .footer { margin-top: 48px; padding-top: 16px; border-top: 1px solid #D4A437; font-size: 13px; color: #5C3A3F; }
  </style>
</head>
<body>
  <div class="kicker">Potre Maamor Cultural Heritage Archive · Wear the Heritage. Know the Story.</div>
  <h1>${title}</h1>
  ${sections.map((s) => `<h2>${s.heading}</h2><p>${s.body}</p>`).join('\n')}
  <div class="footer">Prepared by Potre Maamor. Educational use encouraged with attribution to Maranao cultural bearers of Lanao del Sur.</div>
</body>
</html>`;

  const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
