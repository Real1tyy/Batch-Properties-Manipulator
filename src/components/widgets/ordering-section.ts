import { renderCollapsibleSection } from "./collapsible-section";

export interface OrderingSectionOptions {
  container: HTMLElement;
  propertyOrder: string[];
  collapsedSections: Map<string, boolean>;
}

export function renderOrderingSection(options: OrderingSectionOptions): void {
  const { container, propertyOrder, collapsedSections } = options;

  if (propertyOrder.length === 0) {
    container.createEl("p", {
      cls: "bpm-hint",
      text: 'Click "Analyze" in the Filter section to load the property order from matched files.',
    });
    return;
  }

  renderCollapsibleSection(
    container,
    `Property Order (${propertyOrder.length})`,
    collapsedSections,
    (body) => {
      body.createEl("p", {
        cls: "bpm-hint",
        text: "Drag properties or use the arrow buttons to reorder. Properties not present in a file will be skipped for that file.",
      });

      const listEl = body.createDiv({ cls: "bpm-order-list" });
      let dragSourceIndex = -1;

      const getItemIndex = (el: HTMLElement): number => {
        const items = Array.from(listEl.children) as HTMLElement[];
        return items.indexOf(el);
      };

      const updateIndices = () => {
        const items = Array.from(listEl.children) as HTMLElement[];
        items.forEach((item, i) => {
          const indexEl = item.querySelector(
            ".bpm-order-item-index",
          ) as HTMLElement;
          if (indexEl) indexEl.setText(`${i + 1}`);
        });
      };

      const updateButtonStates = () => {
        const items = Array.from(listEl.children) as HTMLElement[];
        const last = items.length - 1;
        items.forEach((item, i) => {
          const buttons = item.querySelectorAll(
            ".bpm-btn-icon-move",
          ) as NodeListOf<HTMLButtonElement>;
          if (buttons[0]) buttons[0].disabled = i === 0;
          if (buttons[1]) buttons[1].disabled = i === 0;
          if (buttons[2]) buttons[2].disabled = i === last;
          if (buttons[3]) buttons[3].disabled = i === last;
        });
      };

      const moveItem = (fromIndex: number, toIndex: number) => {
        if (fromIndex === toIndex) return;
        if (fromIndex < 0 || toIndex < 0) return;
        if (
          fromIndex >= propertyOrder.length ||
          toIndex >= propertyOrder.length
        )
          return;

        const [moved] = propertyOrder.splice(fromIndex, 1);
        propertyOrder.splice(toIndex, 0, moved);

        const items = Array.from(listEl.children) as HTMLElement[];
        const movedEl = items[fromIndex];
        if (toIndex >= items.length - 1) {
          listEl.appendChild(movedEl);
        } else {
          const refEl =
            fromIndex < toIndex ? items[toIndex + 1] : items[toIndex];
          listEl.insertBefore(movedEl, refEl);
        }

        updateIndices();
        updateButtonStates();
      };

      const createItem = (key: string, index: number): HTMLElement => {
        const item = createDiv({ cls: "bpm-order-item" });
        item.draggable = true;

        item.createSpan({ cls: "bpm-order-item-drag-handle", text: "⠿" });
        item.createSpan({ cls: "bpm-order-item-index", text: `${index + 1}` });
        item.createSpan({ cls: "bpm-order-item-label", text: key });

        const actions = item.createDiv({ cls: "bpm-order-item-actions" });

        const topBtn = actions.createEl("button", {
          text: "⇈",
          cls: "bpm-btn-icon-move",
          attr: { title: "Move to top" },
        });
        topBtn.disabled = index === 0;
        topBtn.addEventListener("click", () => {
          moveItem(getItemIndex(item), 0);
        });

        const upBtn = actions.createEl("button", {
          text: "↑",
          cls: "bpm-btn-icon-move",
          attr: { title: "Move up" },
        });
        upBtn.disabled = index === 0;
        upBtn.addEventListener("click", () => {
          const i = getItemIndex(item);
          moveItem(i, i - 1);
        });

        const downBtn = actions.createEl("button", {
          text: "↓",
          cls: "bpm-btn-icon-move",
          attr: { title: "Move down" },
        });
        downBtn.disabled = index === propertyOrder.length - 1;
        downBtn.addEventListener("click", () => {
          const i = getItemIndex(item);
          moveItem(i, i + 1);
        });

        const bottomBtn = actions.createEl("button", {
          text: "⇊",
          cls: "bpm-btn-icon-move",
          attr: { title: "Move to bottom" },
        });
        bottomBtn.disabled = index === propertyOrder.length - 1;
        bottomBtn.addEventListener("click", () => {
          moveItem(getItemIndex(item), propertyOrder.length - 1);
        });

        item.addEventListener("dragstart", (e) => {
          dragSourceIndex = getItemIndex(item);
          item.addClass("bpm-order-item-dragging");
          if (e.dataTransfer) {
            e.dataTransfer.effectAllowed = "move";
            e.dataTransfer.setData("text/plain", "");
          }
        });

        item.addEventListener("dragend", () => {
          item.removeClass("bpm-order-item-dragging");
          listEl.querySelectorAll(".bpm-order-item-drag-over").forEach((el) => {
            el.removeClass("bpm-order-item-drag-over");
          });
          dragSourceIndex = -1;
        });

        item.addEventListener("dragover", (e) => {
          e.preventDefault();
          if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
          const targetIndex = getItemIndex(item);
          if (targetIndex !== dragSourceIndex) {
            item.addClass("bpm-order-item-drag-over");
          }
        });

        item.addEventListener("dragleave", () => {
          item.removeClass("bpm-order-item-drag-over");
        });

        item.addEventListener("drop", (e) => {
          e.preventDefault();
          item.removeClass("bpm-order-item-drag-over");
          const targetIndex = getItemIndex(item);
          if (dragSourceIndex >= 0 && dragSourceIndex !== targetIndex) {
            moveItem(dragSourceIndex, targetIndex);
            dragSourceIndex = targetIndex;
          }
        });

        return item;
      };

      propertyOrder.forEach((key, index) => {
        listEl.appendChild(createItem(key, index));
      });
    },
  );
}

export interface OrderActionsOptions {
  container: HTMLElement;
  hasItems: boolean;
  onPreview: () => void;
  onApply: () => void;
}

export function renderOrderActions(options: OrderActionsOptions): void {
  const { container, hasItems, onPreview, onApply } = options;
  if (!hasItems) return;

  const actionsEl = container.createDiv({ cls: "bpm-actions" });

  const previewBtn = actionsEl.createEl("button", {
    text: "Preview",
    cls: "bpm-btn",
  });
  previewBtn.addEventListener("click", () => onPreview());

  const applyBtn = actionsEl.createEl("button", {
    text: "Apply",
    cls: "bpm-btn bpm-btn-cta",
  });
  applyBtn.addEventListener("click", () => onApply());
}
