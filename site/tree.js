(function () {
  const root = document.getElementById("tree");
  const groups = [];
  let total = 0;

  function url(dir, file) {
    return encodeURI(dir + "/" + file);
  }

  function countOf(def) {
    return (def.files ? def.files.length : 0) +
      (def.groups || []).reduce(function (n, s) { return n + countOf(s); }, 0);
  }

  function makeThumb(group, dir, file) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "thumb";
    btn.title = dir + "/" + file;

    const box = document.createElement("span");
    box.className = "box";
    const img = document.createElement("img");
    img.loading = "eager";
    img.alt = file;
    img.src = url(dir, file);
    box.appendChild(img);

    const name = document.createElement("span");
    name.className = "name";
    name.textContent = file;

    btn.appendChild(box);
    btn.appendChild(name);

    const index = group.items.length;
    group.items.push({ file: file, url: url(dir, file), btn: btn });
    btn.addEventListener("click", function () { window.viewItem(group, index); });
    total++;
    return btn;
  }

  function makeGrid(group, dir, files) {
    const grid = document.createElement("div");
    grid.className = "thumb-grid";
    files.forEach(function (f) { grid.appendChild(makeThumb(group, dir, f)); });
    return grid;
  }

  function buildGroup(def, parentLabel, nested) {
    const group = {
      label: parentLabel ? parentLabel + " / " + def.name : def.name,
      dir: def.dir,
      items: []
    };
    groups.push(group);

    const details = document.createElement("details");
    details.className = "tree-group" + (nested ? " nested" : "");
    details.open = true;

    const summary = document.createElement("summary");
    const title = document.createElement("span");
    title.className = "tree-title";
    title.textContent = def.name;
    const count = document.createElement("span");
    count.className = "count";
    count.textContent = countOf(def);
    summary.appendChild(title);
    summary.appendChild(count);
    details.appendChild(summary);

    if (def.files && def.files.length) {
      details.appendChild(makeGrid(group, def.dir, def.files));
    }
    (def.groups || []).forEach(function (sub) {
      details.appendChild(buildGroup(sub, group.label, true));
    });

    return details;
  }

  STRUCTURE.forEach(function (def) {
    root.appendChild(buildGroup(def, null, false));
  });

  window.TREE_GROUPS = groups;
  document.getElementById("workCount").textContent = total + " works";
})();
