const {sections, initial, validateContent, validAsset} = adminSchema;
const $ = selector => document.querySelector(selector);
const icons = {
  services:"M12 21s-7-4.7-7-10V5l7-3 7 3v6c0 5.3-7 10-7 10z M9 11h6m-3-3v6",
  pin:"M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0z M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0z",
  blog:"M5 3h14v18H5z M8 7h8m-8 5h8m-8 5h5",
  briefcase:"M3 7h18v13H3z M8 7V4h8v3m-13 6h18m-11-1v3h4v-3",
  faq:"M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z M9 9a3 3 0 0 1 6 0c0 2-3 2-3 4m0 4h.01",
  chat:"M20 15a3 3 0 0 1-3 3H9l-5 3V6a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3z M8 8h8m-8 4h5",
  site:"M3 4h18v16H3z M3 9h18m-14 4h4m-4 3h9",
};
let state;
let active;
let selected = new Map();
let locked = new WeakSet();
let dirty = false;
let saving = false;
let setup = false;
let fieldId = 0;
let assetTarget;
let assetFiles;

function node(tag, text, className) {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  if (className) element.className = className;
  return element;
}
function button(text, className, action) {
  const element = node("button",text,className);
  element.type = "button";
  element.addEventListener("click",action);
  return element;
}
async function api(path, options) {
  const response = await fetch(path,options);
  const result = await response.json();
  if (!response.ok) {
    const error = new Error(result.error);
    error.status = response.status;
    throw error;
  }
  return result;
}
const post = (path,data) => api(path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
function status(text,error = false) {
  $("#publish-message").textContent = text;
  $("#publish-message").classList.toggle("error",error);
}
function updateSave() {
  $("#publish").disabled = saving || !dirty;
  $("#save-state").textContent = saving ? "Saving…" : dirty ? "Unsaved changes" : "All changes saved";
  $("#save-state").classList.toggle("dirty",dirty);
}
function edited() {
  if (!dirty) status("");
  dirty = true;
  updateSave();
}
function showLogin(firstRun) {
  setup = firstRun;
  $("#startup").hidden = true;
  $("#studio").hidden = true;
  $("#login").hidden = false;
  $("#login-form").reset();
  $("#login-error").hidden = true;
  $("#login-title").textContent = setup ? "Create your password" : "Sign in";
  $("#login-copy").textContent = setup ? "Choose a password of at least 12 characters for the Razom admin portal." : "Enter your password to manage the Razom website.";
  $("#sign-in").textContent = setup ? "Create password" : "Sign in";
  $("#confirm-label").hidden = $("#confirm").hidden = !setup;
  $("#confirm").required = setup;
  $("#password").autocomplete = setup ? "new-password" : "current-password";
  $("#password").focus();
}
function icon(type) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns,"svg");
  svg.setAttribute("viewBox","0 0 24 24");
  svg.setAttribute("aria-hidden","true");
  const path = document.createElementNS(ns,"path");
  for (const [key,value] of Object.entries({d:icons[type],fill:"none",stroke:"currentColor","stroke-width":"1.55","stroke-linecap":"round","stroke-linejoin":"round"})) path.setAttribute(key,value);
  svg.append(path);
  return svg;
}
function route() {
  const requested = location.hash.slice(1);
  return sections.find(section => section.id === requested) || sections[0];
}
function renderNav() {
  $("#section-nav").replaceChildren(...sections.map(section => {
    const link = node("a");
    link.href = "#" + section.id;
    if (section === active) link.setAttribute("aria-current","page");
    link.append(icon(section.icon),section.label);
    return link;
  }));
}
function displayName(item) {
  return item.title || item.name || item.question || item.heading || "Untitled";
}
function fieldWrap(spec, control) {
  const wrapper = node("div",undefined,"field");
  const label = node("label",spec.label);
  control.id = "field-" + (++fieldId);
  label.htmlFor = control.id;
  wrapper.append(label,control);
  if (spec.help) {
    const hint = node("small",spec.help);
    hint.id = control.id + "-hint";
    control.setAttribute("aria-describedby",hint.id);
    wrapper.append(hint);
  }
  return wrapper;
}
function inputs(specs, model, onUpdate = edited) {
  const container = node("div",undefined,"fields");
  for (const spec of specs) {
    const control = field(spec, model[spec.key] ?? initial(spec), value => {
      model[spec.key] = value;
      onUpdate();
      if (spec.type === "select") toggleConditions();
    }, locked.has(model));
    container.append(control);
  }
  function toggleConditions() {
    specs.forEach((spec,index) => {
      if (spec.when) container.children[index].hidden = (model[spec.when[0]] === spec.when[1]) !== spec.when[2];
    });
  }
  toggleConditions();
  return container;
}
function field(spec,value,update,lockedRecord = false) {
  if (spec.type === "group") {
    const wrapper = node("details",undefined,"nested");
    wrapper.open = spec.key !== null;
    const form = inputs(spec.fields,value,()=>update(value));
    wrapper.append(node("summary",spec.label),form);
    return wrapper;
  }
  if (spec.type === "array") return arrayField(spec,value,update);
  if (spec.type === "image" || spec.type === "asset") return imageField(spec,value,update);
  if (spec.type === "pair") {
    const wrapper = node("div",undefined,"pair");
    for (const [index,label] of ["Label","Value"].entries()) {
      const input = node("input");
      input.value = value[index];
      input.addEventListener("input",()=>{value[index] = input.value; update(value);});
      wrapper.append(fieldWrap({label},input));
    }
    return wrapper;
  }
  if (spec.type === "checkbox") {
    const input = node("input");
    input.type = "checkbox";
    input.checked = value;
    const wrapper = fieldWrap(spec,input);
    wrapper.classList.add("checkbox");
    wrapper.prepend(input);
    input.addEventListener("change",()=>update(input.checked));
    return wrapper;
  }
  const textarea = spec.type === "textarea" || spec.type === "lines";
  const select = spec.type === "select";
  const input = node(textarea ? "textarea" : select ? "select" : "input");
  if (select) input.append(...spec.options.map(([id,label])=>new Option(label,id)));
  if (!textarea && !select) input.type = ({date:"date",https:"url",number:"number"})[spec.type] || "text";
  if (spec.type === "slug") {
    input.readOnly = lockedRecord;
    input.placeholder = "example-entry";
  }
  if (spec.type === "number") { input.min = 0; input.max = 100; input.step = "any"; }
  input.value = spec.type === "lines" ? value.join("\n") : value;
  input.required = Boolean(spec.required);
  input.addEventListener(select ? "change" : "input",()=> {
    const updated = spec.type === "lines" ? input.value.split("\n").map(line=>line.trim()).filter(Boolean)
      : spec.type === "number" ? Number(input.value) : input.value;
    update(updated);
  });
  return fieldWrap(spec,input);
}
function arrayField(spec,values,update) {
  const group = node("div",undefined,"array");
  const rows = node("div",undefined,"fields");
  function remove(index) {
    values.splice(index,1);
    update(values);
    draw();
  }
  function move(index,by) {
    const other = index + by;
    [values[index], values[other]] = [values[other], values[index]];
    update(values);
    draw();
    rows.children[other].querySelector("input,summary,button")?.focus();
  }
  function draw() {
    rows.replaceChildren(...values.map((value,index) => {
      const row = node("div",undefined,"array-row");
      const control = field(spec.item,value,updated=>{values[index] = updated;update(values);});
      if (spec.item.type === "group") {
        control.querySelector("summary").textContent = displayName(value) === "Untitled" ? spec.item.label + " " + (index + 1) : displayName(value);
        control.open = index === values.length - 1;
      }
      const actions = node("div",undefined,"array-actions");
      const up = button("Move up","",()=>move(index,-1));
      up.disabled = index === 0;
      const down = button("Move down","",()=>move(index,1));
      down.disabled = index === values.length - 1;
      actions.append(up,down,button("Remove","",()=>confirmRemove(()=>remove(index))));
      row.append(control,actions);
      return row;
    }));
  }
  draw();
  group.append(node("p",spec.label,"field-label"),rows,button(spec.add,"button secondary",()=>{
    values.push(initial(spec.item));
    update(values);
    draw();
    rows.lastElementChild.querySelector("input,summary,button")?.focus();
  }));
  return group;
}
function imageField(spec,value,update) {
  const isObject = spec.type === "image";
  const current = isObject ? value : {src:value};
  const input = node("input");
  const preview = node("img",undefined,"asset-preview");
  preview.alt = "";
  input.value = current.src || "";
  function apply() {
    current.src = input.value.trim();
    preview.hidden = !validAsset(current.src);
    if (!preview.hidden) preview.src = "/" + current.src;
  }
  function changed() { apply();update(isObject ? current : current.src); }
  apply();
  input.addEventListener("input",changed);
  const wrapper = fieldWrap(spec,input);
  const row = node("div",undefined,"image-row");
  row.append(input,button("Choose image","button secondary",()=>openAssets(path=>{input.value=path;changed();})));
  wrapper.append(row,preview);
  if (isObject) {
    const alt = node("input");
    alt.value = current.alt || "";
    alt.addEventListener("input",()=>{current.alt=alt.value;changed();});
    wrapper.append(fieldWrap({label:"Alternative text"},alt));
  }
  return wrapper;
}
async function openAssets(target) {
  assetTarget = target;
  $("#asset-search").value = "";
  $("#asset-message").textContent = "Loading images…";
  $("#asset-grid").replaceChildren();
  $("#asset-dialog").showModal();
  try {
    assetFiles = (await api("/api/assets")).files;
    $("#asset-message").textContent = "";
    drawAssets();
  } catch(error) {$("#asset-message").textContent=error.message;}
}
function drawAssets() {
  const query = $("#asset-search").value.trim().toLowerCase();
  const files = (assetFiles || []).filter(path => path.toLowerCase().includes(query));
  $("#asset-grid").replaceChildren(...files.map(path => {
    const option = button(path.slice(7),"",()=>chooseAsset(path));
    const thumb = node("img");
    thumb.loading = "lazy";
    thumb.alt = "";
    thumb.src = "/" + path;
    option.prepend(thumb);
    return option;
  }));
}
function chooseAsset(path) { assetTarget(path); $("#asset-dialog").close(); }
$("#asset-search").addEventListener("input",drawAssets);
$("#close-assets").addEventListener("click",()=>$("#asset-dialog").close());
$("#upload-asset").addEventListener("change",async event=>{
  const file = event.target.files[0];
  if (!file) return;
  $("#asset-message").textContent = "Uploading image…";
  try {
    chooseAsset((await api("/api/assets",{method:"POST",body:file})).path);
  } catch(error) {$("#asset-message").textContent=error.message;}
  finally {event.target.value="";}
});

function confirmRemove(action) {
  const dialog = $("#remove-dialog");
  dialog.returnValue = "cancel";
  dialog.addEventListener("close",()=>{if(dialog.returnValue==="remove") action();},{once:true});
  dialog.showModal();
}
function render() {
  active = route();
  renderNav();
  $("#crumb").textContent = active.label;
  $("#page-title").textContent = active.label;
  $("#page-description").textContent = active.description;
  $("#preview").href = new URL(active.href,$("#visit-site").href).href;
  const data = state.content[active.id];
  const settings = node("details",undefined,"panel settings");
  settings.open = !active.list;
  settings.append(node("summary","Page copy"),inputs(active.settings,data));
  const area = $("#section-content");
  area.replaceChildren(settings);
  if (!active.list) return;

  const records = data[active.list];
  const columns = node("div",undefined,"content-grid");
  const collection = node("section",undefined,"panel");
  const header = node("div",undefined,"collection-head");
  const list = node("div",undefined,"collection-list");
  const editor = node("section",undefined,"panel editor");
  const editorHeader = node("div",undefined,"editor-head");
  const currentIndex = Math.min(selected.get(active.id) ?? 0,records.length - 1);
  const record = records[currentIndex];
  header.append(node("h2",active.id === "faq" ? "Categories" : "Entries"),button("Add " + active.singular,"button secondary",()=>{
    const fresh = Object.fromEntries(active.fields.map(spec=>[spec.key,initial(spec)]));
    if (active.id === "blog") fresh.publishedAt = new Date().toISOString().slice(0,10);
    records.push(fresh);
    selected.set(active.id,records.length-1);
    edited();
    render();
    $(".editor input")?.focus();
  }));
  collection.append(header,list);
  records.forEach((item,index)=>{
    const link = button("","",()=>{
      selected.set(active.id,index);
      render();
      if (matchMedia("(max-width:620px)").matches) $(".editor").scrollIntoView({block:"start"});
    });
    link.setAttribute("aria-current",String(index===currentIndex));
    link.append(node("span",displayName(item)));
    if (active.id === "careers") link.append(node("span",item.status === "open" ? "Open" : "Closed","record-status"));
    list.append(link);
  });
  if (!record) {
    editor.append(node("p","No " + active.label.toLowerCase() + " yet.","empty"));
  } else {
    editorHeader.append(node("h2",displayName(record)),button("Remove","delete",()=>confirmRemove(()=>{
      records.splice(currentIndex,1);
      edited();
      render();
    })));
    const fields = inputs(active.fields,record);
    const nameInput = fields.querySelector("input");
    nameInput?.addEventListener("input",()=>{
      editorHeader.querySelector("h2").textContent = displayName(record);
      list.children[currentIndex].firstElementChild.textContent = displayName(record);
    });
    const slug = fields.querySelector('input[placeholder="example-entry"]');
    if (slug && !slug.readOnly) nameInput?.addEventListener("blur",()=>{
      if (!slug.value && nameInput.value) {
        slug.value = nameInput.value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
        slug.dispatchEvent(new Event("input"));
      }
    });
    editor.append(editorHeader,fields);
  }
  columns.append(collection,editor);
  area.append(columns);
}
function lockExistingSlugs() {
  locked = new WeakSet();
  for (const section of sections) if (section.list) {
    for (const item of state.content[section.id][section.list]) locked.add(item);
  }
}
async function openStudio() {
  state = await api("/api/content");
  selected = new Map();
  dirty = false;
  lockExistingSlugs();
  $("#login").hidden = true;
  $("#studio").hidden = false;
  $("#startup").hidden = true;
  updateSave();
  render();
}
$("#login-form").addEventListener("submit",async event=>{
  event.preventDefault();
  const pass = $("#password").value;
  const error = $("#login-error");
  error.hidden = true;
  $("#sign-in").disabled = true;
  try {
    if (setup && pass !== $("#confirm").value) throw new Error("The passwords don’t match.");
    await post(setup ? "/api/setup" : "/api/login",{password:pass});
    $("#login-form").reset();
    await openStudio();
  } catch (failure) {error.textContent=failure.message;error.hidden=false;}
  finally {$("#sign-in").disabled=false;}
});
$("#reveal-password").addEventListener("click",()=>{
  const input = $("#password");
  const show = input.type === "password";
  input.type = show ? "text" : "password";
  $("#reveal-password").textContent = show ? "Hide" : "Show";
  $("#reveal-password").setAttribute("aria-label", (show ? "Hide" : "Show") + " password");
});
$("#export-content").addEventListener("click", async () => {
  if (saving) return;
  try {
    const published = await api("/api/content");
    const file = new Blob([JSON.stringify(published.content, null, 2)], {type:"application/json"});
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = "razom-content-" + new Date().toISOString().slice(0,10) + ".json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    status("Published content backup downloaded.");
  } catch (error) { status(error.message, true); }
});
$("#restore-content").addEventListener("click", () => {
  if (!saving) $("#backup-file").click();
});
$("#backup-file").addEventListener("change", async ({target}) => {
  const file = target.files[0];
  target.value = "";
  if (!file || saving) return;
  try {
    if (file.size > 2000000) throw new Error("Choose a Razom content backup under 2 MB.");
    const snapshot = JSON.parse(await file.text());
    validateContent(snapshot);
    if (!state || saving || (dirty && !window.confirm("Replace the unsaved changes with this backup?"))) return;
    state.content = snapshot;
    selected.clear();
    lockExistingSlugs();
    edited();
    render();
    status("Backup loaded as a draft. Review it, then save to publish the restored content.");
  } catch {
    status("Choose a valid Razom content backup. Your current content was kept.", true);
  }
});
$("#publish").addEventListener("click",async ()=>{
  const snapshot = structuredClone(state.content);
  try { validateContent(snapshot); }
  catch(error) {status(error.message,true);return;}
  saving = true;
  updateSave();
  $("#section-content").inert = true;
  try {
    state.revision = (await post("/api/content",{revision:state.revision,content:snapshot})).revision;
    dirty = false;
    lockExistingSlugs();
    render();
    status("Saved. Refresh the public page to see the update.");
  } catch (error) {status(error.message,true);}
  finally {saving=false;$("#section-content").inert=false;updateSave();}
});
$("#sign-out").addEventListener("click",async ()=>{
  if (saving || (dirty && !window.confirm("Sign out and discard unsaved changes?"))) return;
  try {
    await post("/api/logout",{});
    state = null;
    dirty = false;
    showLogin(false);
  } catch(error) {status(error.message,true);}
});
window.addEventListener("hashchange",()=>{if(state) {render();$("#page-title").focus();}});
window.addEventListener("beforeunload",event=>{if(dirty){event.preventDefault();event.returnValue=true;}});
(async ()=>{
  try {
    const session = await api("/api/session");
    if (session.signedIn) await openStudio();else showLogin(session.setup);
  } catch (error) {$("#startup").textContent=error.message;}
})();
