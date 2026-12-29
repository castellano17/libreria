const LINE_BREAK_TAGS = /<br\s*\/?>|<\/(p|div|li)>/gi;

export function toPlainText(html) {
  const htmlWithLineBreaks = html.replace(LINE_BREAK_TAGS, "$&\n");
  const parsed = new DOMParser().parseFromString(
    htmlWithLineBreaks,
    "text/html",
  );
  return parsed.body.textContent.replace(/\n{3,}/g, "\n\n").trim();
}
