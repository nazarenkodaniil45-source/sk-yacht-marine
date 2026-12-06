function daysLeft(lastDateStr, intervalDays) {
  const last = new Date(lastDateStr);
  const next = new Date(last.getTime() + intervalDays * 86400000);
  const diff = Math.ceil((next - new Date()) / 86400000);
  return diff;
}

function initLayout(activePage) {
  const data = DB.load();
  const currentYacht = DB.getCurrentYacht(data);

  const urgentTO = data.schedules
    .filter(s => s.yachtId === currentYacht.id)
    .filter(s => daysLeft(s.lastDate, s.intervalDays) <= 14).length;

  const lowParts = data.inventory
    .filter(i => i.yachtId === currentYacht.id && i.qty < i.minQty).length;

  const navItems = [
    { id: 'dashboard', href: 'index.html', icon: '⚡', label: 'Энергосистема' },
    { id: 'fleet', href: 'fleet.html', icon: '⛵', label: 'Схемы и борта' },
    { id: 'journal', href: 'journal.html', icon: '🔌', label: 'Журнал монтажа' },
    { id: 'schedule', href: 'schedule.html', icon: '🔋', label: 'Ревизия и ТО', badge: urgentTO },
    { id: 'inventory', href: 'inventory.html', icon: '🧰', label: 'Электро-ЗИП', badge: lowParts },
    { id: 'checklists', href: 'checklists.html', icon: '☑️', label: 'Протоколы проверок' },
    { id: 'crew', href: 'crew.html', icon: '📡', label: 'Поставщики' }
  ];

  const sidebarEl = document.getElementById('sidebar');
  if (sidebarEl) {
    sidebarEl.innerHTML = `
      <div class="brand">
        <span class="brand-icon">⚡</span>
        <div>
          <div class="brand-title">СК Яхт Марин</div>
          <div class="brand-sub">Судовая электрика и электроника</div>
        </div>
      </div>

      <nav class="nav-menu">
        ${navItems.map(item => `
          <a href="${item.href}" class="nav-link ${activePage === item.id ? 'active' : ''}">
            <span class="nav-icon">${item.icon}</span>
            <span>${item.label}</span>
            ${item.badge > 0 ? `<span class="nav-badge">${item.badge}</span>` : ''}
          </a>
        `).join('')}
      </nav>

      <div class="sidebar-footer">
        <button onclick="DB.exportJSON()" class="btn-outline w-full">⬇ Скачать бэкап</button>
        <label class="btn-outline w-full" style="cursor:pointer;">
          ⬆ Загрузить бэкап
          <input type="file" accept=".json" onchange="DB.importJSON(this.files[0])" style="display:none;" />
        </label>
      </div>
    `;
  }

  const topbarEl = document.getElementById('topbar');
  if (topbarEl) {
    topbarEl.innerHTML = `
      <div class="topbar-left">
        <button id="menuToggle" class="menu-toggle">☰</button>
        <div class="active-yacht-selector">
          <span class="muted">Яхта:</span>
          <select id="globalYachtSelect">
            ${data.yachts.map(y => `
              <option value="${y.id}" ${y.id === currentYacht.id ? 'selected' : ''}>
                ${y.name} — ${y.systemVoltage}
              </option>
            `).join('')}
          </select>
        </div>
      </div>

      <div class="topbar-right">
        <span class="tag">${currentYacht.systemVoltage}</span>
      </div>
    `;

    document.getElementById('globalYachtSelect').addEventListener('change', (e) => {
      const fresh = DB.load();
      fresh.currentYachtId = e.target.value;
      DB.save(fresh);
      window.location.reload();
    });

    document.getElementById('menuToggle').addEventListener('click', () => {
      document.getElementById('sidebar').classList.toggle('open');
    });
  }
}

window.openEditModal = function ({ title, fields, onSave }) {
  let backdrop = document.getElementById('globalEditModal');
  if (!backdrop) {
    backdrop = document.createElement('div');
    backdrop.id = 'globalEditModal';
    backdrop.className = 'modal-backdrop';
    document.body.appendChild(backdrop);

    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) backdrop.classList.remove('open');
    });
  }

  backdrop.innerHTML = `
    <div class="modal-window">
      <div class="modal-header">
        <h3>${title}</h3>
        <button type="button" class="modal-close" id="closeEditModal">✕</button>
      </div>
      <form id="globalEditForm" class="modal-form">
        ${fields.map(f => {
          if (f.type === 'select') {
            return `
              <div class="modal-field">
                <label>${f.label}</label>
                <select name="${f.name}">
                  ${f.options.map(opt => {
                    const val = typeof opt === 'object' ? opt.value : opt;
                    const lbl = typeof opt === 'object' ? opt.label : opt;
                    return `<option value="${val}" ${String(val) === String(f.value) ? 'selected' : ''}>${lbl}</option>`;
                  }).join('')}
                </select>
              </div>
            `;
          }
          return `
            <div class="modal-field">
              <label>${f.label}</label>
              <input
                type="${f.type || 'text'}"
                name="${f.name}"
                value="${String(f.value ?? '').replace(/"/g, '"')}"
                ${f.required ? 'required' : ''}
              />
            </div>
          `;
        }).join('')}
        <div class="modal-footer">
          <button type="button" class="btn-outline" id="cancelEditModal">Отмена</button>
          <button type="submit" class="btn-primary">Сохранить изменения</button>
        </div>
      </form>
    </div>
  `;

  backdrop.classList.add('open');

  const close = () => backdrop.classList.remove('open');
  document.getElementById('closeEditModal').onclick = close;
  document.getElementById('cancelEditModal').onclick = close;

  document.getElementById('globalEditForm').onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const updated = {};
    fields.forEach(f => {
      const raw = fd.get(f.name);
      updated[f.name] = f.type === 'number' ? Number(raw || 0) : raw;
    });
    onSave(updated);
    close();
  };
};