function enhanceApplicationSelect(select) {
  const label = select.closest("label");
  const scroller = select.closest(".career-application-scroll");
  const dialog = select.closest("dialog");
  const sourceOptions = Array.from(select.options);
  const choices = sourceOptions.flatMap((option, index) => option.disabled ? [] : [index]);
  const id = (dialog ? "application-" : "contact-") + select.name;

  const picker = document.createElement("span");
  picker.className = "career-picker";
  const trigger = document.createElement("button");
  trigger.type = "button";
  trigger.id = id;
  trigger.className = "career-picker-button";
  trigger.type = "button";
  trigger.id = id;
  trigger.className = "career-picker-button";
  const value = document.createElement("span");
  value.className = "career-picker-value";
  value.id = id + "-value";
  trigger.append(value);
  const menu = document.createElement("span");
  menu.id = id + "-list";
  menu.className = "career-picker-menu";
  menu.hidden = true;
  menu.setAttribute("role", "listbox");

  const field = document.createElement("div");
  field.className = ["career-application-field", label.className].filter(Boolean).join(" ");
  label.before(field);
  field.append(label, picker, select);
  label.id = id + "-label";
  label.textContent = label.firstChild.textContent.trim();
  label.htmlFor = id;
  trigger.setAttribute("role", "combobox");
  trigger.setAttribute("aria-labelledby", label.id + " " + value.id);
  trigger.setAttribute("aria-controls", menu.id);
  trigger.setAttribute("aria-expanded", "false");
  trigger.setAttribute("aria-haspopup", "listbox");
  if (select.required) trigger.setAttribute("aria-required", "true");
  menu.setAttribute("aria-labelledby", label.id);
  picker.append(trigger, menu);
  select.hidden = true;

  const items = sourceOptions.map((option, index) => {
    const item = document.createElement("span");
    item.id = id + "-option-" + index;
    item.className = "career-picker-option";
    item.dataset.index = index;
    item.textContent = option.text;
    item.setAttribute("role", "option");
    if (option.disabled) item.setAttribute("aria-disabled", "true");
    menu.append(item);
    return item;
  });

  let active = -1;

  function syncValue() {
    value.textContent = select.selectedOptions[0]?.text || "Select one…";
    trigger.classList.toggle("career-picker-placeholder", !select.value);
    items.forEach((item, index) => item.setAttribute("aria-selected", String(index === select.selectedIndex)));
  }

  function closeMenu() {
    menu.hidden = true;
    trigger.setAttribute("aria-expanded", "false");
    trigger.removeAttribute("aria-activedescendant");
    items[active]?.removeAttribute("data-active");
    active = -1;
  }

  function positionMenu() {
    const field = trigger.getBoundingClientRect();
    const available = scroller?.getBoundingClientRect() || { top: 0, bottom: innerHeight };
    const above = field.top - available.top;
    const below = available.bottom - field.bottom;
    const naturalHeight = Math.min(menu.scrollHeight + 2, 280);
    const opensUp = below < naturalHeight + 12 && above > below;
    if (field.bottom < available.top || field.top > available.bottom) {
      closeMenu();
      return;
    }
    picker.classList.toggle("career-picker-up", opensUp);
    menu.style.maxHeight = Math.max(0, Math.min(280, (opensUp ? above : below) - 12)) + "px";
  }

  function setActive(index) {
    items[active]?.removeAttribute("data-active");
    active = index;
    const item = items[active];
    if (!item) return;
    item.dataset.active = "";
    trigger.setAttribute("aria-activedescendant", item.id);
    if (item.offsetTop < menu.scrollTop) menu.scrollTop = item.offsetTop;
    else if (item.offsetTop + item.offsetHeight > menu.scrollTop + menu.clientHeight) {
      menu.scrollTop = item.offsetTop + item.offsetHeight - menu.clientHeight;
    }
  }

  function openMenu() {
    if (choices.length === 0) return;
    menu.hidden = false;
    trigger.setAttribute("aria-expanded", "true");
    positionMenu();
    if (!menu.hidden) setActive(choices.includes(select.selectedIndex) ? select.selectedIndex : choices[0]);
  }

  function choose(index) {
    if (!choices.includes(index)) return;
    select.selectedIndex = index;
    trigger.removeAttribute("aria-invalid");
    select.dispatchEvent(new Event("change", { bubbles: true }));
    closeMenu();
  }

  trigger.addEventListener("click", () => {
    if (menu.hidden) openMenu();
    else closeMenu();
  });
  trigger.addEventListener("keydown", (event) => {
    const key = event.key;
    if (key === "Tab") {
      closeMenu();
      return;
    }
    if (menu.hidden && (key === "ArrowDown" || key === "ArrowUp")) {
      event.preventDefault();
      openMenu();
      return;
    }
    if (menu.hidden) return;
    if (key === "Escape") {
      event.preventDefault();
      closeMenu();
    } else if (key === "Enter" || key === " ") {
      event.preventDefault();
      choose(active);
    } else if (["ArrowDown", "ArrowUp", "Home", "End"].includes(key)) {
      event.preventDefault();
      const current = choices.indexOf(active);
      const next = { ArrowDown: current + 1, ArrowUp: current - 1, Home: 0, End: choices.length - 1 }[key];
      setActive(choices[Math.max(0, Math.min(choices.length - 1, next))]);
    } else if (key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const match = choices.find((index) => sourceOptions[index].text.toLowerCase().startsWith(key.toLowerCase()));
      if (match !== undefined) setActive(match);
    }
  });
  menu.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "mouse") event.preventDefault();
  });
  menu.addEventListener("click", (event) => {
    const item = event.target.closest("[data-index]");
    if (item) choose(Number(item.dataset.index));
  });
  (dialog || document).addEventListener("pointerdown", (event) => {
    if (!picker.contains(event.target)) closeMenu();
  });
  dialog?.addEventListener("close", closeMenu);
  (scroller || window).addEventListener("scroll", () => { if (!menu.hidden) positionMenu(); }, { passive: true });
  select.addEventListener("change", syncValue);
  select.addEventListener("invalid", (event) => {
    event.preventDefault();
    trigger.setAttribute("aria-invalid", "true");
    trigger.focus();
  });
  syncValue();
}
