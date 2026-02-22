export function renderCollapsibleSection(
  container: HTMLElement,
  label: string,
  collapsedSections: Map<string, boolean>,
  renderBody: (body: HTMLElement) => void,
  startCollapsed = false,
): HTMLElement {
  const collapsed = collapsedSections.get(label) ?? startCollapsed;

  const section = container.createDiv({ cls: "bpm-section" });
  const header = section.createDiv({ cls: "bpm-section-header" });
  const toggle = header.createSpan({
    cls: "bpm-toggle-icon",
    text: collapsed ? "▶" : "▼",
  });
  header.createSpan({ text: label });

  const body = section.createDiv({ cls: "bpm-section-body" });
  if (collapsed) body.addClass("bpm-hidden");
  renderBody(body);

  header.addEventListener("click", () => {
    const hidden = body.hasClass("bpm-hidden");
    body.toggleClass("bpm-hidden", !hidden);
    toggle.setText(hidden ? "▼" : "▶");
    collapsedSections.set(label, !hidden);
  });

  return section;
}
