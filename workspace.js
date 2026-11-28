const workspace = document.querySelector("[data-workspace]");
if (workspace) {
  const tablist = workspace.querySelector(".workspace-tabs");
  const session = workspace.querySelector(".workspace-session");
  const shell = workspace.querySelector(".ghostty-shell");
  const close = workspace.querySelector(".ghostty-close");
  const attach = workspace.querySelector(".workspace-attach");
  const help = workspace.querySelector(".workspace-help");
  const panes = [...session.querySelectorAll("[data-tab]")];
  let active = 0;
  let prefix;
  const tabs = panes.map((pane, index) => {
    const tab = document.createElement("button");
    tab.type = "button";
    tab.id = "tab-" + pane.id;
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-controls", pane.id);
    const number = document.createElement("span");
    number.textContent = String(index + 1);
    number.setAttribute("aria-hidden", "true");
    tab.append(number, document.createTextNode(pane.dataset.tab));
    tab.addEventListener("click", () => select(index, true));
    pane.setAttribute("role", "tabpanel");
    pane.setAttribute("aria-labelledby", tab.id);
    pane.tabIndex = 0;
    return tab;
  });
  function select(index, focus = false) {
    active = (index + tabs.length) % tabs.length;
    tabs.forEach((tab, i) => {
      const selected = i === active;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
      panes[i].hidden = !selected;
    });
    if (focus) tabs[active].focus({ preventScroll: true });
  }
  function clearPrefix() {
    clearTimeout(prefix);
    prefix = undefined;
    delete workspace.dataset.prefix;
  }
  function setAttached(attached) {
    clearPrefix();
    session.hidden = !attached;
    close.hidden = !attached;
    shell.hidden = attached;
    (attached ? tabs[active] : attach).focus({ preventScroll: true });
  }
  tablist.setAttribute("role", "tablist");
  tablist.append(...tabs);
  select(0);
  for (const element of [tablist, close, help]) element.hidden = false;
  close.addEventListener("click", () => setAttached(false));
  attach.addEventListener("click", () => setAttached(true));
  workspace.addEventListener("focusout", (event) => {
    if (!workspace.contains(event.relatedTarget)) clearPrefix();
  });
  workspace.addEventListener("keydown", (event) => {
    if (event.defaultPrevented || event.isComposing || event.repeat || session.hidden ||
        event.target.closest("input, textarea, select, [contenteditable]")) return;
    const { key, ctrlKey, altKey, metaKey, shiftKey } = event;
    if (ctrlKey && !altKey && !metaKey && !shiftKey && key.toLowerCase() === "b") {
      event.preventDefault();
      clearPrefix();
      workspace.dataset.prefix = "waiting";
      prefix = setTimeout(clearPrefix, 1600);
      return;
    }
    if (prefix !== undefined) {
      clearPrefix();
      if (!ctrlKey && !altKey && !metaKey && !shiftKey) {
        const numeric = /^[1-9]$/.test(key) && Number(key) <= tabs.length ? Number(key) - 1 : null;
        const index = key === "n" ? active + 1 : key === "p" ? active - 1 : numeric;
        if (key === "d" || index !== null) {
          event.preventDefault();
          if (key === "d") setAttached(false);
          else select(index, true);
          return;
        }
      }
    }
    if (!tablist.contains(event.target) || ctrlKey || altKey || metaKey || shiftKey) return;
    const index = ({ ArrowLeft: active - 1, ArrowRight: active + 1, Home: 0, End: tabs.length - 1 })[key];
    if (typeof index === "number") {
      event.preventDefault();
      select(index, true);
    }
  });
}
