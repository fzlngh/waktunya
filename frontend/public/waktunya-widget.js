(function () {
  var script = document.currentScript;
  if (!script) return;

  var slug = script.getAttribute("data-slug");
  if (!slug) {
    console.error("waktunya.bikinevent.site: tambahkan atribut data-slug pada script widget.");
    return;
  }

  var label = script.getAttribute("data-label") || "Lihat hitung mundur";
  var origin = new URL(script.src, document.baseURI).origin;
  var button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  button.setAttribute("aria-haspopup", "dialog");
  button.style.cssText =
    "appearance:none;border:0;border-radius:999px;background:#d7ad3f;color:#30271b;padding:12px 18px;font:600 14px/1.2 system-ui,sans-serif;cursor:pointer;box-shadow:0 3px 10px rgba(48,39,27,.16)";

  var backdrop = document.createElement("div");
  backdrop.setAttribute("role", "presentation");
  backdrop.style.cssText =
    "position:fixed;inset:0;z-index:2147483000;display:none;align-items:center;justify-content:center;padding:20px;background:rgba(30,26,21,.58);backdrop-filter:blur(3px)";

  var dialog = document.createElement("section");
  dialog.setAttribute("role", "dialog");
  dialog.setAttribute("aria-modal", "true");
  dialog.setAttribute("aria-label", "Hitung mundur acara");
  dialog.style.cssText =
    "position:relative;width:min(560px,100%);height:min(440px,calc(100vh - 40px));padding:10px;border:1px solid rgba(255,255,255,.55);border-radius:16px;background:#f4f1e9;box-shadow:0 22px 70px rgba(0,0,0,.28)";

  var close = document.createElement("button");
  close.type = "button";
  close.textContent = "Tutup";
  close.setAttribute("aria-label", "Tutup popup countdown");
  close.style.cssText =
    "position:absolute;z-index:1;right:17px;top:17px;border:1px solid #d8d5cc;border-radius:999px;background:#f4f1e9;color:#292821;padding:7px 12px;font:600 12px system-ui,sans-serif;cursor:pointer";

  var frame = document.createElement("iframe");
  frame.title = "Hitung mundur acara";
  frame.loading = "lazy";
  frame.referrerPolicy = "strict-origin-when-cross-origin";
  frame.style.cssText = "width:100%;height:100%;border:0;border-radius:10px;background:#f4f1e9";
  frame.src = origin + "/embed/" + encodeURIComponent(slug);

  function closeDialog() {
    backdrop.style.display = "none";
    button.setAttribute("aria-expanded", "false");
    button.focus();
  }

  button.setAttribute("aria-expanded", "false");
  button.addEventListener("click", function () {
    backdrop.style.display = "flex";
    button.setAttribute("aria-expanded", "true");
    close.focus();
  });
  close.addEventListener("click", closeDialog);
  backdrop.addEventListener("click", function (event) {
    if (event.target === backdrop) closeDialog();
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && backdrop.style.display === "flex") closeDialog();
  });
  dialog.appendChild(close);
  dialog.appendChild(frame);
  backdrop.appendChild(dialog);
  function mountWidget() {
    if (!script.parentNode || !document.body) return;
    script.parentNode.insertBefore(button, script.nextSibling);
    document.body.appendChild(backdrop);
  }
  if (document.body) {
    mountWidget();
  } else {
    document.addEventListener("DOMContentLoaded", mountWidget, { once: true });
  }
})();
