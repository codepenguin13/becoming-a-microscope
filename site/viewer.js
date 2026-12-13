(function () {
  let current = null;
  let img = null;
  let nameEl = null;
  let statusEl = null;
  let statementEl = null;
  let emptyEl = null;

  function viewItem(group, index) {
    current = { group: group, index: index };
    const item = group.items[index];
    statementEl.classList.add("hidden");
    emptyEl.classList.add("hidden");
    markActive(group, index);
    nameEl.textContent = "loading " + item.file + " …";
    setStatus("Loading " + group.dir + "/" + item.file);

    img.onload = function () {
      if (!current || current.group !== group || current.index !== index) return;
      img.classList.remove("hidden");
      const pos = (index + 1) + " / " + group.items.length;
      nameEl.textContent = group.label + " — " + item.file + " · " + pos;
      setStatus(group.dir + "/" + item.file);
    };
    img.onerror = function () {
      if (!current || current.group !== group || current.index !== index) return;
      nameEl.textContent = "could not load " + item.file;
      setStatus("Failed to load " + group.dir + "/" + item.file);
    };
    img.src = encodeURI(item.url);
  }

  function showStatement() { statementEl.classList.remove("hidden"); }
  function hideStatement() { statementEl.classList.add("hidden"); }

  function step(dir) {
    if (!current) return;
    const n = current.group.items.length;
    viewItem(current.group, (current.index + dir + n) % n);
  }

  function markActive(group, index) {
    window.TREE_GROUPS.forEach(function (g) {
      g.items.forEach(function (item, i) {
        item.btn.classList.toggle("active", g === group && i === index);
      });
    });
  }

  function setStatus(msg) {
    statusEl.textContent = msg;
  }

  function onKeyDown(e) {
    if (!statementEl.classList.contains("hidden")) return;
    if (e.key === "ArrowLeft") {
      step(-1);
      e.preventDefault();
    } else if (e.key === "ArrowRight") {
      step(1);
      e.preventDefault();
    }
  }

  function init() {
    img = document.getElementById("viewerImg");
    nameEl = document.getElementById("viewerName");
    statusEl = document.getElementById("statusText");
    statementEl = document.getElementById("statement");
    emptyEl = document.getElementById("viewerEmpty");

    document.getElementById("statementBtn").addEventListener("click", showStatement);
    document.getElementById("statementClose").addEventListener("click", hideStatement);
    document.getElementById("prevBtn").addEventListener("click", function () { step(-1); });
    document.getElementById("nextBtn").addEventListener("click", function () { step(1); });
    document.addEventListener("keydown", onKeyDown);
  }

  window.viewItem = viewItem;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
