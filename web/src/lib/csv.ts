// تنزيل جدول CSV (بترميز UTF-8 مع BOM) ليفتح بالعربية بشكل صحيح في Excel.

function cell(v: string | number | null | undefined): string {
  const s = v === null || v === undefined ? "" : String(v);
  const needsQuote = /[",\n\r]/.test(s);
  const escaped = s.replace(/"/g, '""');
  // منع تفسير الخلايا كنصوص معادلة في Excel.
  const safe = /^[=+@-]/.test(escaped) || escaped.startsWith("\t") ? `'${escaped}` : escaped;
  return needsQuote ? `"${safe}"` : safe;
}

export function downloadCsv(
  filename: string,
  headers: string[],
  rows: (string | number | null | undefined)[][],
) {
  const lines = [headers.map(cell).join(","), ...rows.map((r) => r.map(cell).join(","))];
  const blob = new Blob(["\uFEFF" + lines.join("\r\n")], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
