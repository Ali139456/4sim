// SCORM 1.2 package export (PRD W05): a small zip an LMS (Moodle, Totara, Cornerstone…) can import.
// The package opens the simulation from this site in a frame; when the run ends the player posts
// the score, and the package reports it to the LMS (cmi.core.score.raw, lesson_status).
// LTI 1.3 is not covered.

import type { Scenario } from "./types";

// ------------------------------------------------------------------ tiny zip writer (stored, no compression)
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

export function crc32(data: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++)
    c = CRC_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** Build a zip archive with the files stored uncompressed. */
export function zip(
  files: { name: string; data: string | Uint8Array }[],
): Uint8Array {
  const enc = new TextEncoder();
  const local: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  for (const f of files) {
    const name = enc.encode(f.name);
    const data = typeof f.data === "string" ? enc.encode(f.data) : f.data;
    const crc = crc32(data);
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true);
    h.setUint16(4, 20, true);
    h.setUint16(6, 0x0800, true); // UTF-8 names
    h.setUint16(8, 0, true); // stored
    h.setUint32(14, crc, true);
    h.setUint32(18, data.length, true);
    h.setUint32(22, data.length, true);
    h.setUint16(26, name.length, true);
    local.push(new Uint8Array(h.buffer), name, data);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true);
    c.setUint16(4, 20, true);
    c.setUint16(6, 20, true);
    c.setUint16(8, 0x0800, true);
    c.setUint32(16, crc, true);
    c.setUint32(20, data.length, true);
    c.setUint32(24, data.length, true);
    c.setUint16(28, name.length, true);
    c.setUint32(42, offset, true);
    central.push(new Uint8Array(c.buffer), name);
    offset += 30 + name.length + data.length;
  }
  const size = central.reduce((t, b) => t + b.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, size, true);
  end.setUint32(16, offset, true);
  const parts = [...local, ...central, new Uint8Array(end.buffer)];
  const out = new Uint8Array(parts.reduce((t, b) => t + b.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

// ------------------------------------------------------------------ SCORM 1.2 package
const xml = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&apos;",
      })[c]!,
  );

export function manifest(s: Scenario): string {
  const id = `4sim-${s.id}`.replace(/[^A-Za-z0-9_.-]/g, "-");
  return `<?xml version="1.0" encoding="UTF-8"?>
<manifest identifier="${id}" version="1"
  xmlns="http://www.imsproject.org/xsd/imscp_rootv1p1p2"
  xmlns:adlcp="http://www.adlnet.org/xsd/adlcp_rootv1p2"
  xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
  xsi:schemaLocation="http://www.imsproject.org/xsd/imscp_rootv1p1p2 imscp_rootv1p1p2.xsd http://www.imsglobal.org/xsd/imsmd_rootv1p2p1 imsmd_rootv1p2p1.xsd http://www.adlnet.org/xsd/adlcp_rootv1p2 adlcp_rootv1p2.xsd">
  <metadata><schema>ADL SCORM</schema><schemaversion>1.2</schemaversion></metadata>
  <organizations default="org">
    <organization identifier="org">
      <title>${xml(s.title)}</title>
      <item identifier="item" identifierref="res" isvisible="true">
        <title>${xml(s.title)}</title>
        <adlcp:masteryscore>70</adlcp:masteryscore>
      </item>
    </organization>
  </organizations>
  <resources>
    <resource identifier="res" type="webcontent" adlcp:scormtype="sco" href="index.html">
      <file href="index.html"/>
    </resource>
  </resources>
</manifest>
`;
}

/** The launch page: finds the LMS API, opens the simulation, and reports the result. */
export function launchPage(
  s: Scenario,
  origin: string,
  passMark: number,
): string {
  const url = `${origin}/app/play/${encodeURIComponent(s.id)}?scorm=1`;
  return `<!doctype html>
<html lang="${xml(s.lang ?? "en")}"><head><meta charset="utf-8"><title>${xml(s.title)}</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>html,body{margin:0;height:100%;font-family:system-ui,sans-serif}iframe{border:0;width:100%;height:100%}#msg{position:fixed;bottom:8px;left:8px;font-size:12px;color:#666}</style>
</head><body>
<iframe id="sim" src="${xml(url)}" allow="microphone; autoplay" title="${xml(s.title)}"></iframe>
<div id="msg"></div>
<script>
(function () {
  var ORIGIN = ${JSON.stringify(origin)}, PASS = ${Number(passMark) || 70};
  function find(w) { for (var i = 0; w && i < 10; i++) { if (w.API) return w.API; if (w.parent === w) break; w = w.parent; } return null; }
  var api = find(window) || (window.opener && find(window.opener));
  var done = false;
  if (api) { api.LMSInitialize(""); if (api.LMSGetValue("cmi.core.lesson_status") === "not attempted") { api.LMSSetValue("cmi.core.lesson_status", "incomplete"); api.LMSCommit(""); } }
  else document.getElementById("msg").textContent = "No LMS found: the result is kept in 4SiM only.";
  window.addEventListener("message", function (e) {
    if (e.origin !== ORIGIN || !e.data || e.data.type !== "4sim-score" || !api) return;
    var score = Math.max(0, Math.min(100, Math.round(Number(e.data.score) || 0)));
    api.LMSSetValue("cmi.core.score.min", "0");
    api.LMSSetValue("cmi.core.score.max", "100");
    api.LMSSetValue("cmi.core.score.raw", String(score));
    api.LMSSetValue("cmi.core.lesson_status", e.data.passed || score >= PASS ? "passed" : "failed");
    api.LMSCommit("");
    done = true;
  });
  window.addEventListener("beforeunload", function () { if (api) { if (!done) api.LMSSetValue("cmi.core.exit", "suspend"); api.LMSFinish(""); } });
})();
</script>
</body></html>
`;
}

export function scormPackage(
  s: Scenario,
  origin: string,
  passMark: number,
): Uint8Array {
  return zip([
    { name: "imsmanifest.xml", data: manifest(s) },
    { name: "index.html", data: launchPage(s, origin, passMark) },
  ]);
}

export function downloadScorm(s: Scenario, passMark: number) {
  const bytes = scormPackage(s, location.origin, passMark);
  const url = URL.createObjectURL(
    new Blob([bytes.buffer as ArrayBuffer], { type: "application/zip" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = `${s.title.replace(/[^\w-]+/g, "-").slice(0, 60) || "simulation"}-scorm12.zip`;
  a.click();
  URL.revokeObjectURL(url);
}
