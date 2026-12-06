const DEFAULT_DB = {
  currentYachtId: 'y-1',
  yachts: [
    {
      id: 'y-1',
      name: 'SY Северный Ветер',
      model: 'Bavaria Cruiser 46 (2019)',
      systemVoltage: '12V DC / 230V AC',
      serviceBank: 'LiFePO4 400 Ач (12V) + BMS',
      starterBank: 'AGM 95 Ач (Двигатель) + AGM 75 Ач (Подрулька)',
      inverterCharger: 'Victron MultiPlus 12/3000/120',
      generator: 'Fischer Panda 8000i (420 м/ч)',
      solar: '2x 320W + Victron SmartSolar MPPT 100/50',
      marina: 'Сочи, Имеретинский порт, пирс 4'
    },
    {
      id: 'y-2',
      name: 'MY Аквамарин',
      model: 'Azimut 50 Fly (2021)',
      systemVoltage: '24V DC / 230V AC (2x 32A)',
      serviceBank: 'AGM 600 Ач (24V, 4x300Ач 12V)',
      starterBank: '2x AGM 180 Ач (24V)',
      inverterCharger: 'Mastervolt Mass Combi Ultra 24/3500-100',
      generator: 'Onan 11 kW (685 м/ч)',
      solar: 'Нет',
      marina: 'Новороссийск, Яхт-клуб'
    }
  ],
  works: [
    {
      id: 1,
      yachtId: 'y-1',
      date: '2026-11-15',
      category: 'АКБ и зарядка',
      voltage: '12V DC',
      title: 'Сборка и балансировка сервисной группы LiFePO4 400Ач + настройка Orion-Tr',
      master: 'Даниил (Судовой электрик)',
      cost: 42000,
      status: 'done',
      notes: 'Установлен DC-DC конвертер Victron Orion-Tr Smart 12/12-30A для защиты генератора.'
    },
    {
      id: 2,
      yachtId: 'y-1',
      date: '2026-11-28',
      category: 'NMEA 2000 и навигация',
      voltage: '12V DC',
      title: 'Прокладка магистрали NMEA 2000 и подключение датчика ветра Raymarine i60',
      master: 'Даниил (Судовой электрик)',
      cost: 18500,
      status: 'done',
      notes: 'Установлены терминаторы 120 Ом на концах шины, питание через отдельный автомат 3А.'
    },
    {
      id: 3,
      yachtId: 'y-1',
      date: '2026-12-20',
      category: 'Береговое питание 220В',
      voltage: '230V AC',
      title: 'Установка гальванического изолятора 32А и замена береговой розетки Marinco',
      master: 'Даниил (Судовой электрик)',
      cost: 24000,
      status: 'plan',
      notes: 'Закупить кабель луженый 3x4 мм² и термоусадку с клеевым слоем.'
    },
    {
      id: 4,
      yachtId: 'y-2',
      date: '2026-11-19',
      category: 'Щиты, свет и трюм',
      voltage: '24V DC',
      title: 'Замена поплавкового выключателя и автоматики трюмной помпы миделя',
      master: 'Даниил (Судовой электрик)',
      cost: 9500,
      status: 'done',
      notes: 'Поставлен бесконтактный датчик уровня Water Witch 24V.'
    }
  ],
  schedules: [
    { id: 101, yachtId: 'y-1', title: 'Тест емкости и балансировка ячеек сервисных АКБ', intervalDays: 180, lastDate: '2026-11-15' },
    { id: 102, yachtId: 'y-1', title: 'Ревизия берегового ввода 220В, проверка УЗО и заземления', intervalDays: 90, lastDate: '2026-08-20' },
    { id: 103, yachtId: 'y-1', title: 'Замер блуждающих токов в воде (опорный электрод Ag/AgCl)', intervalDays: 180, lastDate: '2026-06-10' },
    { id: 104, yachtId: 'y-2', title: 'Протяжка силовых шин 24V и проверка стартерных АКБ', intervalDays: 180, lastDate: '2026-10-01' }
  ],
  inventory: [
    { id: 201, yachtId: 'y-1', name: 'Предохранитель силовой ANL 150A (Victron)', spec: '12/24V, болтовой', location: 'Электрический рундук, кейс №1', qty: 3, minQty: 2 },
    { id: 202, yachtId: 'y-1', name: 'Кабель судовой луженый (Tinned Copper) 2x6 мм²', spec: 'Красный/черный, бухта', location: 'Ахтерпик, полка Б', qty: 12, minQty: 10 },
    { id: 203, yachtId: 'y-1', name: 'Коннектор T-образный NMEA 2000 Micro-C', spec: '5-pin IP67', location: 'Штурманский стол, ящик 2', qty: 1, minQty: 2 },
    { id: 204, yachtId: 'y-2', name: 'Реле силовое 24V 70A с диодом', spec: '4-pin, герметичное', location: 'Машинное отделение, ЗИП', qty: 2, minQty: 1 }
  ],
  checklists: [
    { id: 401, yachtId: 'y-1', group: 'Диагностика энергосистемы', text: 'Проверить падение напряжения под нагрузкой на клеммах инвертора (не более 0.3В)', done: true },
    { id: 402, yachtId: 'y-1', group: 'Диагностика энергосистемы', text: 'Проверить срабатывание кнопки «Тест» на всех УЗО 230В', done: false },
    { id: 403, yachtId: 'y-1', group: 'Диагностика энергосистемы', text: 'Осмотреть силовые наконечники на нагрев тепловизором или пирометром', done: false },
    { id: 404, yachtId: 'y-1', group: 'Зимняя консервация электрики', text: 'Отключить массу сервисной и стартерной групп, оставить зарядку в режиме Storage', done: false }
  ],
  contractors: [
    { id: 301, name: 'Марин-Электро Юг', role: 'Поставщик Victron Energy, луженого кабеля и клемм', phone: '+7 (918) 442-11-09', city: 'Сочи / Краснодар', notes: 'Есть в наличии кабель КГтп-ХЛ и тиннированный провод' },
    { id: 302, name: 'Навигация-Сервис', role: 'Ремонт картплоттеров Raymarine, Garmin, B&G', phone: '+7 (928) 115-88-32', city: 'Новороссийск', notes: 'Перепрошивка радаров и автопилотов' }
  ]
};

const DB = {
  load() {
    const raw = localStorage.getItem('sk_yacht_electro_db');
    if (!raw) {
      this.save(DEFAULT_DB);
      return JSON.parse(JSON.stringify(DEFAULT_DB));
    }
    return JSON.parse(raw);
  },
  save(data) {
    localStorage.setItem('sk_yacht_electro_db', JSON.stringify(data));
  },
  getCurrentYacht(data) {
    return data.yachts.find(y => y.id === data.currentYachtId) || data.yachts[0];
  },
  exportJSON() {
    const data = this.load();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `СК_Яхт_Марин_Электрика_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
  },
  importJSON(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(e.target.result);
        if (parsed.yachts && parsed.works) {
          this.save(parsed);
          window.location.reload();
        } else {
          alert('Неверный формат файла бэкапа.');
        }
      } catch {
        alert('Ошибка чтения JSON-файла.');
      }
    };
    reader.readAsText(file);
  }
};