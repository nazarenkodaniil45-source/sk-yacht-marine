const ELECTRO_CATEGORIES = [
  'АКБ и зарядка',
  'Береговое питание 220В',
  'Генераторы и инверторы',
  'NMEA 2000 и навигация',
  'Щиты, свет и трюм',
  'Подводная защита и заземление'
];

// 1. ДАШБОРД ЭНЕРГОСИСТЕМЫ (index.html)
function renderDashboard() {
  const data = DB.load();
  const yacht = DB.getCurrentYacht(data);
  const works = data.works.filter(w => w.yachtId === yacht.id);
  const schedules = data.schedules.filter(s => s.yachtId === yacht.id);
  const parts = data.inventory.filter(i => i.yachtId === yacht.id);

  const doneCost = works.filter(w => w.status === 'done').reduce((a, b) => a + Number(b.cost || 0), 0);
  const planCost = works.filter(w => w.status === 'plan').reduce((a, b) => a + Number(b.cost || 0), 0);
  const urgentTO = schedules.filter(s => daysLeft(s.lastDate, s.intervalDays) <= 14);
  const lowParts = parts.filter(p => p.qty < p.minQty);

  document.getElementById('dashYachtTitle').textContent = `${yacht.name} — Паспорт энергосистемы`;
  document.getElementById('dashYachtMeta').textContent = `${yacht.model} • Сеть: ${yacht.systemVoltage} • Стоянка: ${yacht.marina}`;

  document.getElementById('kpiContainer').innerHTML = `
    <div class="kpi-card">
      <div class="kpi-label">Сервисная группа АКБ</div>
      <div class="kpi-val" style="font-size:18px;">${yacht.serviceBank}</div>
      <div class="kpi-sub">Инвертор: ${yacht.inverterCharger}</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Выполнено электроработ</div>
      <div class="kpi-val green">${doneCost.toLocaleString('ru-RU')} ₽</div>
      <div class="kpi-sub">Закрытых нарядов: ${works.filter(w => w.status === 'done').length}</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Смета в плане</div>
      <div class="kpi-val blue">${planCost.toLocaleString('ru-RU')} ₽</div>
      <div class="kpi-sub">Запланировано работ: ${works.filter(w => w.status === 'plan').length}</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Контроль и ЗИП</div>
      <div class="kpi-val ${urgentTO.length + lowParts.length > 0 ? 'warn' : 'green'}">
        ${urgentTO.length + lowParts.length} позиций
      </div>
      <div class="kpi-sub">Ревизий: ${urgentTO.length} • Электро-ЗИП: ${lowParts.length}</div>
    </div>
  `;

  document.getElementById('dashSchedules').innerHTML = schedules.length === 0
    ? '<p class="muted">Регламент ревизий не задан.</p>'
    : schedules.map(s => {
        const left = daysLeft(s.lastDate, s.intervalDays);
        const cls = left <= 0 ? 'badge-red' : left <= 14 ? 'badge-amber' : 'badge-green';
        return `
          <div class="mini-row">
            <div>
              <strong>${s.title}</strong>
              <div class="muted small">Раз в ${s.intervalDays} дн. (последняя: ${s.lastDate})</div>
            </div>
            <span class="badge ${cls}">${left <= 0 ? `Просрочено ${Math.abs(left)} дн.` : `Через ${left} дн.`}</span>
          </div>
        `;
      }).join('');

  document.getElementById('dashRecentWorks').innerHTML = works.slice(0, 4).map(w => `
    <div class="mini-row">
      <div>
        <strong>${w.title}</strong>
        <div class="muted small">${w.date} • ${w.category} (${w.voltage})</div>
      </div>
      <div style="text-align:right">
        <div><strong>${Number(w.cost).toLocaleString('ru-RU')} ₽</strong></div>
        <span class="badge ${w.status === 'done' ? 'badge-green' : 'badge-amber'}">${w.status === 'done' ? 'Выполнено' : 'В плане'}</span>
      </div>
    </div>
  `).join('') || '<p class="muted">Записей пока нет.</p>';
}

// 2. СХЕМЫ И БОРТА (fleet.html)
function renderFleetPage() {
  const data = DB.load();
  const grid = document.getElementById('fleetGrid');

  grid.innerHTML = data.yachts.map(y => {
    const isActive = y.id === data.currentYachtId;
    return `
      <div class="card fleet-card ${isActive ? 'active-border' : ''}">
        <div class="flex-between">
          <h3>${y.name}</h3>
          <div class="actions-cell">
            <button class="btn-icon" onclick="editYacht('${y.id}')">✏️ Правка</button>
            ${isActive ? '<span class="badge badge-blue">Активна</span>' : `<button class="btn-small" onclick="selectFleetYacht('${y.id}')">Выбрать</button>`}
          </div>
        </div>
        <p class="muted" style="margin: 4px 0 12px;">${y.model} • <span class="tag">${y.systemVoltage}</span></p>
        <div class="specs-list">
          <div><span>Сервисные АКБ:</span> <strong>${y.serviceBank || '—'}</strong></div>
          <div><span>Стартерные АКБ:</span> <strong>${y.starterBank || '—'}</strong></div>
          <div><span>Инвертор / ЗУ:</span> <strong>${y.inverterCharger || '—'}</strong></div>
          <div><span>Генератор:</span> <strong>${y.generator || '—'}</strong></div>
          <div><span>Солнечные панели:</span> <strong>${y.solar || '—'}</strong></div>
          <div><span>Марина:</span> <strong>${y.marina || '—'}</strong></div>
        </div>
        ${data.yachts.length > 1 ? `<button class="btn-danger-text" style="margin-top:12px" onclick="deleteYacht('${y.id}')">Удалить борт</button>` : ''}
      </div>
    `;
  }).join('');

  document.getElementById('addYachtForm').onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const fresh = DB.load();
    const newYacht = {
      id: 'y-' + Date.now(),
      name: fd.get('name'),
      model: fd.get('model'),
      systemVoltage: fd.get('systemVoltage'),
      serviceBank: fd.get('serviceBank'),
      starterBank: fd.get('starterBank'),
      inverterCharger: fd.get('inverterCharger'),
      generator: fd.get('generator'),
      solar: fd.get('solar'),
      marina: fd.get('marina')
    };
    fresh.yachts.push(newYacht);
    fresh.currentYachtId = newYacht.id;
    DB.save(fresh);
    window.location.reload();
  };
}

window.editYacht = (id) => {
  const data = DB.load();
  const yacht = data.yachts.find(y => y.id === id);
  if (!yacht) return;

  openEditModal({
    title: `Электропаспорт: ${yacht.name}`,
    fields: [
      { name: 'name', label: 'Название яхты', value: yacht.name, required: true },
      { name: 'model', label: 'Модель и год', value: yacht.model, required: true },
      { name: 'systemVoltage', label: 'Бортовая сеть', value: yacht.systemVoltage },
      { name: 'serviceBank', label: 'Сервисная группа АКБ', value: yacht.serviceBank },
      { name: 'starterBank', label: 'Стартерные / подрулевые АКБ', value: yacht.starterBank },
      { name: 'inverterCharger', label: 'Инвертор / Зарядное устройство', value: yacht.inverterCharger },
      { name: 'generator', label: 'Дизель-генератор', value: yacht.generator },
      { name: 'solar', label: 'Солнечные панели / MPPT', value: yacht.solar },
      { name: 'marina', label: 'Марина базирования', value: yacht.marina }
    ],
    onSave: (updated) => {
      const fresh = DB.load();
      fresh.yachts = fresh.yachts.map(y => y.id === id ? { ...y, ...updated } : y);
      DB.save(fresh);
      window.location.reload();
    }
  });
};

window.selectFleetYacht = (id) => {
  const data = DB.load();
  data.currentYachtId = id;
  DB.save(data);
  window.location.reload();
};

window.deleteYacht = (id) => {
  if (!confirm('Удалить этот борт?')) return;
  const data = DB.load();
  data.yachts = data.yachts.filter(y => y.id !== id);
  if (data.currentYachtId === id) data.currentYachtId = data.yachts[0].id;
  DB.save(data);
  window.location.reload();
};

// 3. ЖУРНАЛ ЭЛЕКТРОМОНТАЖА (journal.html)
function renderJournalPage() {
  const data = DB.load();
  const yacht = DB.getCurrentYacht(data);
  document.getElementById('workDateInput').valueAsDate = new Date();

  const drawList = () => {
    const fresh = DB.load();
    const q = document.getElementById('searchWork').value.toLowerCase();
    const cat = document.getElementById('filterCat').value;
    const st = document.getElementById('filterSt').value;

    const list = fresh.works
      .filter(w => w.yachtId === yacht.id)
      .filter(w => cat === 'all' || w.category === cat)
      .filter(w => st === 'all' || w.status === st)
      .filter(w => w.title.toLowerCase().includes(q) || (w.notes || '').toLowerCase().includes(q))
      .sort((a, b) => new Date(b.date) - new Date(a.date));

    document.getElementById('worksTableBody').innerHTML = list.map(w => `
      <tr>
        <td>
          <button class="badge ${w.status === 'done' ? 'badge-green' : 'badge-amber'}" onclick="toggleJournalStatus(${w.id})">
            ${w.status === 'done' ? '✓ Выполнено' : '⏳ В плане'}
          </button>
        </td>
        <td><strong>${w.date}</strong><div class="muted small">${w.voltage || ''}</div></td>
        <td><span class="tag">${w.category}</span></td>
        <td>
          <strong>${w.title}</strong>
          ${w.notes ? `<div class="muted small">${w.notes}</div>` : ''}
        </td>
        <td>${w.master || '—'}</td>
        <td><strong>${Number(w.cost).toLocaleString('ru-RU')} ₽</strong></td>
        <td>
          <div class="actions-cell">
            <button class="btn-icon" onclick="editJournalWork(${w.id})">✏️</button>
            <button class="btn-danger-text" onclick="removeJournalWork(${w.id})">✕</button>
          </div>
        </td>
      </tr>
    `).join('') || '<tr><td colspan="7" class="muted" style="text-align:center;padding:24px;">Записей по электрике не найдено</td></tr>';
  };

  document.getElementById('journalForm').onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const fresh = DB.load();
    fresh.works.unshift({
      id: Date.now(),
      yachtId: yacht.id,
      date: fd.get('date'),
      voltage: fd.get('voltage'),
      category: fd.get('category'),
      title: fd.get('title'),
      master: fd.get('master'),
      cost: Number(fd.get('cost') || 0),
      status: fd.get('status'),
      notes: fd.get('notes')
    });
    DB.save(fresh);
    e.target.reset();
    document.getElementById('workDateInput').valueAsDate = new Date();
    drawList();
  };

  document.getElementById('searchWork').oninput = drawList;
  document.getElementById('filterCat').onchange = drawList;
  document.getElementById('filterSt').onchange = drawList;
  drawList();
}

window.exportJournalCSV = () => {
  const data = DB.load();
  const yacht = DB.getCurrentYacht(data);
  const list = data.works.filter(w => w.yachtId === yacht.id);
  const headers = ['Дата', 'Контур', 'Узел', 'Работы', 'Мастер', 'Стоимость', 'Статус', 'Сечения / Артикулы'];
  const rows = list.map(w => [
    w.date, `"${w.voltage || ''}"`, `"${w.category}"`, `"${w.title.replace(/"/g, '""')}"`,
    `"${(w.master || '').replace(/"/g, '""')}"`, w.cost,
    w.status === 'done' ? 'Выполнено' : 'В плане', `"${(w.notes || '').replace(/"/g, '""')}"`
  ]);
  const csv = '\uFEFF' + [headers.join(';'), ...rows.map(r => r.join(';'))].join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
  a.download = `СК_Яхт_Марин_Электрика_${yacht.name.replace(/\s+/g, '_')}.csv`;
  a.click();
};

window.editJournalWork = (id) => {
  const data = DB.load();
  const work = data.works.find(w => w.id === id);
  if (!work) return;

  openEditModal({
    title: 'Редактировать электромонтажную работу',
    fields: [
      { name: 'title', label: 'Наименование работ', value: work.title, required: true },
      { name: 'category', label: 'Узел / Система', type: 'select', value: work.category, options: ELECTRO_CATEGORIES },
      { name: 'voltage', label: 'Контур напряжения', type: 'select', value: work.voltage, options: ['12V DC', '24V DC', '48V DC', '230V AC', 'NMEA 2000 / Data'] },
      { name: 'status', label: 'Статус', type: 'select', value: work.status, options: [
        { value: 'done', label: 'Выполнено' },
        { value: 'plan', label: 'В плане' }
      ]},
      { name: 'date', label: 'Дата', type: 'date', value: work.date, required: true },
      { name: 'master', label: 'Исполнитель', value: work.master },
      { name: 'cost', label: 'Стоимость (₽)', type: 'number', value: work.cost },
      { name: 'notes', label: 'Сечения кабеля, номиналы автоматов, примечания', value: work.notes }
    ],
    onSave: (updated) => {
      const fresh = DB.load();
      fresh.works = fresh.works.map(w => w.id === id ? { ...w, ...updated } : w);
      DB.save(fresh);
      renderJournalPage();
    }
  });
};

window.toggleJournalStatus = (id) => {
  const data = DB.load();
  data.works = data.works.map(w => w.id === id ? { ...w, status: w.status === 'done' ? 'plan' : 'done' } : w);
  DB.save(data);
  renderJournalPage();
};

window.removeJournalWork = (id) => {
  const data = DB.load();
  data.works = data.works.filter(w => w.id !== id);
  DB.save(data);
  renderJournalPage();
};

// 4. РЕВИЗИЯ И ТО ЭЛЕКТРИКИ (schedule.html)
function renderSchedulePage() {
  const data = DB.load();
  const yacht = DB.getCurrentYacht(data);
  document.getElementById('schedLastDate').valueAsDate = new Date();

  const list = data.schedules.filter(s => s.yachtId === yacht.id);
  document.getElementById('scheduleCards').innerHTML = list.map(s => {
    const left = daysLeft(s.lastDate, s.intervalDays);
    const passed = Math.max(0, s.intervalDays - left);
    const pct = Math.min(100, Math.round((passed / s.intervalDays) * 100));
    const color = left <= 0 ? 'red' : left <= 14 ? 'amber' : 'blue';

    return `
      <div class="card">
        <div class="flex-between">
          <h3>${s.title}</h3>
          <div class="actions-cell">
            <button class="btn-icon" onclick="editSchedule(${s.id})">✏️</button>
            <span class="badge badge-${color}">
              ${left <= 0 ? `Просрочено ${Math.abs(left)} дн.` : `Осталось ${left} дн.`}
            </span>
          </div>
        </div>
        <p class="muted small" style="margin:6px 0 12px;">Периодичность: раз в ${s.intervalDays} дн. • Последняя ревизия: ${s.lastDate}</p>
        <div class="progress-track"><div class="progress-bar bg-${color}" style="width:${pct}%"></div></div>
        <div class="flex-between" style="margin-top:14px;">
          <button class="btn-danger-text" onclick="deleteSchedule(${s.id})">Удалить</button>
          <button class="btn-small" onclick="resetSchedule(${s.id})">✓ Проведено сегодня</button>
        </div>
      </div>
    `;
  }).join('') || '<p class="muted">Нет задач регламентной ревизии.</p>';

  document.getElementById('scheduleForm').onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const fresh = DB.load();
    fresh.schedules.push({
      id: Date.now(),
      yachtId: yacht.id,
      title: fd.get('title'),
      intervalDays: Number(fd.get('intervalDays')),
      lastDate: fd.get('lastDate')
    });
    DB.save(fresh);
    window.location.reload();
  };
}

window.editSchedule = (id) => {
  const data = DB.load();
  const item = data.schedules.find(s => s.id === id);
  if (!item) return;

  openEditModal({
    title: 'Редактировать регламент ревизии',
    fields: [
      { name: 'title', label: 'Название проверки', value: item.title, required: true },
      { name: 'intervalDays', label: 'Интервал (дней)', type: 'number', value: item.intervalDays, required: true },
      { name: 'lastDate', label: 'Дата последней проверки', type: 'date', value: item.lastDate, required: true }
    ],
    onSave: (updated) => {
      const fresh = DB.load();
      fresh.schedules = fresh.schedules.map(s => s.id === id ? { ...s, ...updated } : s);
      DB.save(fresh);
      window.location.reload();
    }
  });
};

window.resetSchedule = (id) => {
  const data = DB.load();
  const yacht = DB.getCurrentYacht(data);
  const item = data.schedules.find(s => s.id === id);
  if (item) {
    const today = new Date().toISOString().slice(0, 10);
    item.lastDate = today;
    data.works.unshift({
      id: Date.now(),
      yachtId: yacht.id,
      date: today,
      voltage: yacht.systemVoltage,
      category: 'АКБ и зарядка',
      title: `Плановая ревизия: ${item.title}`,
      master: 'СК Яхт Марин',
      cost: 0,
      status: 'done',
      notes: 'Выполнено по графику ревизии.'
    });
    DB.save(data);
    window.location.reload();
  }
};

window.deleteSchedule = (id) => {
  const data = DB.load();
  data.schedules = data.schedules.filter(s => s.id !== id);
  DB.save(data);
  window.location.reload();
};

// 5. ЭЛЕКТРО-ЗИП (inventory.html)
function renderInventoryPage() {
  const data = DB.load();
  const yacht = DB.getCurrentYacht(data);
  const list = data.inventory.filter(i => i.yachtId === yacht.id);

  document.getElementById('inventoryBody').innerHTML = list.map(i => {
    const low = i.qty < i.minQty;
    return `
      <tr>
        <td><strong>${i.name}</strong></td>
        <td><code>${i.spec || '—'}</code></td>
        <td>${i.location || '—'}</td>
        <td>
          <span class="badge ${low ? 'badge-red' : 'badge-green'}">${i.qty} / мин. ${i.minQty}</span>
        </td>
        <td>
          <div class="actions-cell">
            <button class="btn-small" onclick="changePartQty(${i.id}, -1)">-</button>
            <button class="btn-small" onclick="changePartQty(${i.id}, 1)">+</button>
            <button class="btn-icon" onclick="editPart(${i.id})">✏️</button>
            <button class="btn-danger-text" onclick="deletePart(${i.id})">✕</button>
          </div>
        </td>
      </tr>
    `;
  }).join('') || '<tr><td colspan="5" class="muted" style="text-align:center;padding:24px;">Электро-ЗИП пуст.</td></tr>';

  document.getElementById('partForm').onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const fresh = DB.load();
    fresh.inventory.push({
      id: Date.now(),
      yachtId: yacht.id,
      name: fd.get('name'),
      spec: fd.get('spec'),
      location: fd.get('location'),
      qty: Number(fd.get('qty')),
      minQty: Number(fd.get('minQty'))
    });
    DB.save(fresh);
    window.location.reload();
  };
}

window.editPart = (id) => {
  const data = DB.load();
  const part = data.inventory.find(i => i.id === id);
  if (!part) return;

  openEditModal({
    title: 'Редактировать позицию электро-ЗИП',
    fields: [
      { name: 'name', label: 'Наименование (предохранитель, кабель, реле...)', value: part.name, required: true },
      { name: 'spec', label: 'Номинал / Сечение / Артикул', value: part.spec },
      { name: 'location', label: 'Место хранения на борту', value: part.location },
      { name: 'qty', label: 'В наличии (шт / м)', type: 'number', value: part.qty, required: true },
      { name: 'minQty', label: 'Минимальный остаток', type: 'number', value: part.minQty, required: true }
    ],
    onSave: (updated) => {
      const fresh = DB.load();
      fresh.inventory = fresh.inventory.map(i => i.id === id ? { ...i, ...updated } : i);
      DB.save(fresh);
      window.location.reload();
    }
  });
};

window.changePartQty = (id, delta) => {
  const data = DB.load();
  data.inventory = data.inventory.map(i => i.id === id ? { ...i, qty: Math.max(0, i.qty + delta) } : i);
  DB.save(data);
  window.location.reload();
};

window.deletePart = (id) => {
  const data = DB.load();
  data.inventory = data.inventory.filter(i => i.id !== id);
  DB.save(data);
  window.location.reload();
};

// 6. ПРОТОКОЛЫ ПРОВЕРОК (checklists.html)
function renderChecklistsPage() {
  const data = DB.load();
  const yacht = DB.getCurrentYacht(data);
  const items = (data.checklists || []).filter(c => c.yachtId === yacht.id);
  const groups = [...new Set(items.map(i => i.group))];

  document.getElementById('checklistContainer').innerHTML = groups.length === 0
    ? '<p class="muted">Протоколы проверок пока не созданы.</p>'
    : groups.map(grp => `
      <div class="card">
        <div class="flex-between">
          <h3>${grp}</h3>
          <button class="btn-small" onclick="resetChecklistGroup('${grp}')">Сбросить галочки</button>
        </div>
        ${items.filter(i => i.group === grp).map(i => `
          <div class="checklist-item ${i.done ? 'checked' : ''}">
            <input type="checkbox" ${i.done ? 'checked' : ''} onchange="toggleCheckItem(${i.id})" />
            <span style="flex:1;">${i.text}</span>
            <button class="btn-icon" onclick="editCheckItem(${i.id})">✏️</button>
            <button class="btn-danger-text" onclick="deleteCheckItem(${i.id})">✕</button>
          </div>
        `).join('')}
      </div>
    `).join('');

  document.getElementById('checkForm').onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const fresh = DB.load();
    if (!fresh.checklists) fresh.checklists = [];
    fresh.checklists.push({
      id: Date.now(),
      yachtId: yacht.id,
      group: fd.get('group').trim(),
      text: fd.get('text').trim(),
      done: false
    });
    DB.save(fresh);
    window.location.reload();
  };
}

window.toggleCheckItem = (id) => {
  const data = DB.load();
  data.checklists = data.checklists.map(c => c.id === id ? { ...c, done: !c.done } : c);
  DB.save(data);
  renderChecklistsPage();
};

window.editCheckItem = (id) => {
  const data = DB.load();
  const item = data.checklists.find(c => c.id === id);
  if (!item) return;

  openEditModal({
    title: 'Редактировать пункт протокола',
    fields: [
      { name: 'group', label: 'Раздел проверки', value: item.group, required: true },
      { name: 'text', label: 'Контрольный замер / действие', value: item.text, required: true }
    ],
    onSave: (updated) => {
      const fresh = DB.load();
      fresh.checklists = fresh.checklists.map(c => c.id === id ? { ...c, ...updated } : c);
      DB.save(fresh);
      renderChecklistsPage();
    }
  });
};

window.resetChecklistGroup = (grp) => {
  const data = DB.load();
  const yacht = DB.getCurrentYacht(data);
  data.checklists = data.checklists.map(c => (c.yachtId === yacht.id && c.group === grp) ? { ...c, done: false } : c);
  DB.save(data);
  renderChecklistsPage();
};

window.deleteCheckItem = (id) => {
  const data = DB.load();
  data.checklists = data.checklists.filter(c => c.id !== id);
  DB.save(data);
  renderChecklistsPage();
};

// 7. ПОСТАВЩИКИ И СЕРВИС (crew.html)
function renderCrewPage() {
  const data = DB.load();
  document.getElementById('crewGrid').innerHTML = data.contractors.map(c => `
    <div class="card">
      <div class="flex-between">
        <h3>${c.name}</h3>
        <div class="actions-cell">
          <button class="btn-icon" onclick="editContractor(${c.id})">✏️</button>
          <button class="btn-danger-text" onclick="deleteContractor(${c.id})">✕</button>
        </div>
      </div>
      <div class="tag" style="display:inline-block;margin:6px 0;">${c.role}</div>
      <p style="margin:6px 0;">📞 <strong>${c.phone}</strong></p>
      <p class="muted small">📍 ${c.city}</p>
      <p class="muted small" style="margin-top:6px;">${c.notes}</p>
    </div>
  `).join('');

  document.getElementById('crewForm').onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const fresh = DB.load();
    fresh.contractors.push({
      id: Date.now(),
      name: fd.get('name'),
      role: fd.get('role'),
      phone: fd.get('phone'),
      city: fd.get('city'),
      notes: fd.get('notes')
    });
    DB.save(fresh);
    window.location.reload();
  };
}

window.editContractor = (id) => {
  const data = DB.load();
  const c = data.contractors.find(item => item.id === id);
  if (!c) return;

  openEditModal({
    title: 'Редактировать поставщика',
    fields: [
      { name: 'name', label: 'Название компании / специалиста', value: c.name, required: true },
      { name: 'role', label: 'Профиль (кабель, АКБ, навигация)', value: c.role, required: true },
      { name: 'phone', label: 'Телефон', value: c.phone, required: true },
      { name: 'city', label: 'Город', value: c.city },
      { name: 'notes', label: 'Примечания', value: c.notes }
    ],
    onSave: (updated) => {
      const fresh = DB.load();
      fresh.contractors = fresh.contractors.map(item => item.id === id ? { ...item, ...updated } : item);
      DB.save(fresh);
      window.location.reload();
    }
  });
};

window.deleteContractor = (id) => {
  const data = DB.load();
  data.contractors = data.contractors.filter(c => c.id !== id);
  DB.save(data);
  window.location.reload();
};