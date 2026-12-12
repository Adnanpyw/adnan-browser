/* Adnan Browser — sistem ölçerleri ve cihaz içi kayıtlar.
   Electron'dan bağımsız tutulur: `node tools/sysinfo.cjs` ile tek başına test edilebilir. */
const os = require('os');
const fs = require('fs');
const path = require('path');

/* ---------------- CPU: iki örnek arasındaki kullanım oranı ---------------- */
function cpuTimes() {
  let idle = 0;
  let total = 0;
  for (const c of os.cpus()) {
    for (const k of Object.keys(c.times)) total += c.times[k];
    idle += c.times.idle;
  }
  return { idle, total };
}

/* ---------------- GPU: Windows'ta wmic/PowerShell sayaçları ---------------- */
let gpuName = '';
function detectGpuName() {
  if (gpuName) return gpuName;
  if (process.platform !== 'win32') {
    gpuName = 'GPU bilgisi bu platformda yok';
    return gpuName;
  }
  try {
    const { execFileSync } = require('child_process');
    const out = execFileSync(
      'powershell',
      ['-NoProfile', '-Command', '(Get-CimInstance Win32_VideoController | Select-Object -First 1).Name'],
      { encoding: 'utf8', timeout: 6000, windowsHide: true }
    );
    gpuName = String(out || '').trim() || 'Bilinmiyor';
  } catch {
    gpuName = 'Bilinmiyor';
  }
  return gpuName;
}

/* ---------------- disk ---------------- */
function diskFree() {
  try {
    const st = fs.statfsSync(process.env.SystemDrive ? process.env.SystemDrive + '\\' : '/');
    return { free: st.bsize * st.bavail, total: st.bsize * st.blocks };
  } catch {
    return { free: 0, total: 0 };
  }
}

/* ---------------- ölçüm nesnesi ---------------- */
function createMonitor() {
  const start = cpuTimes();
  const t0 = Date.now();
  return {
    sample() {
      const prev = { ...start };
      const now = cpuTimes();
      const totalDelta = now.total - prev.total || 1;
      const idleDelta = now.idle - prev.idle;
      const cpu = Math.max(0, Math.min(100, (1 - idleDelta / totalDelta) * 100));

      const totalMem = os.totalmem();
      const freeMem = os.freemem();
      const memUsed = totalMem - freeMem;

      const d = diskFree();
      const procMem = process.memoryUsage();

      return {
        cpu: Math.round(cpu * 10) / 10,
        cpuCount: os.cpus().length,
        cpuModel: (os.cpus()[0] || {}).model || '—',
        memUsed,
        memTotal: totalMem,
        memPct: Math.round((memUsed / totalMem) * 1000) / 10,
        heapMB: Math.round(procMem.rss / 1048576),
        diskFree: d.free,
        diskTotal: d.total,
        diskPct: d.total ? Math.round((1 - d.free / d.total) * 1000) / 10 : 0,
        gpu: detectGpuName(),
        uptime: Math.round(os.uptime()),
        platform: os.platform() + ' ' + os.release(),
        appUptime: Math.round((Date.now() - t0) / 1000)
      };
    }
  };
}

/* ---------------- indirilenler kaydı ---------------- */
function downloadStore(file) {
  const read = () => {
    try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return []; }
  };
  const write = list => {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(list.slice(0, 500), null, 2), 'utf8');
  };
  return {
    list: read,
    add(item) {
      const list = read();
      list.unshift(item);
      write(list);
      return item;
    },
    remove(id) {
      write(read().filter(x => x.id !== id));
      return true;
    },
    clear() { write([]); return true; }
  };
}

/* ---------------- geçmiş kaydı ---------------- */
function historyStore(file) {
  const read = () => {
    try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return []; }
  };
  const write = list => {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(list.slice(0, 5000), null, 2), 'utf8');
  };
  return {
    list: read,
    add(entry) {
      const list = read();
      if (!entry || !entry.url) return false;
      const last = list[0];
      if (last && last.url === entry.url && Date.now() - last.at < 3000) return false;
      list.unshift({ url: entry.url, title: entry.title || entry.url, at: Date.now() });
      write(list);
      return true;
    },
    search(q) {
      const s = String(q || '').toLowerCase();
      if (!s) return read().slice(0, 200);
      return read().filter(x => (x.url + ' ' + x.title).toLowerCase().includes(s)).slice(0, 200);
    },
    remove(id) {
      write(read().filter(x => x.at !== id));
      return true;
    },
    clear() { write([]); return true; }
  };
}

module.exports = { createMonitor, cpuTimes, detectGpuName, downloadStore, historyStore, diskFree };
