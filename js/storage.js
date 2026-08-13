/**
 * storage.js
 * ------------------------------------------------------------------
 * DataManager — a single, centralized data-access layer that simulates
 * a backend database using window.localStorage.
 *
 * Every other module talks to the "database" ONLY through DataManager.
 * No other file should call localStorage directly.
 * ------------------------------------------------------------------
 */

const DataManager = (() => {

  const KEYS = {
    PATIENTS: 'hq_patients',
    DEPARTMENTS: 'hq_departments',
    ROOMS: 'hq_rooms',
    TICKETS: 'hq_tickets',
    HISTORY: 'hq_history',
    USERS: 'hq_users',
    SETTINGS: 'hq_settings',
    CURRENT_TICKET: 'hq_current_ticket',
    DARK_MODE: 'hq_dark_mode',
    SESSION: 'hq_session',
    SEEDED: 'hq_seeded_v1'
  };

  // ---------------------------------------------------------------
  // Low level safe read/write (fallback if localStorage unavailable)
  // ---------------------------------------------------------------
  let memoryFallback = {};
  let storageAvailable = true;

  function testStorage() {
    try {
      const t = '__hq_test__';
      window.localStorage.setItem(t, '1');
      window.localStorage.removeItem(t);
      return true;
    } catch (e) {
      return false;
    }
  }
  storageAvailable = testStorage();

  function readRaw(key) {
    try {
      if (storageAvailable) {
        const v = window.localStorage.getItem(key);
        return v === null ? null : v;
      }
      return memoryFallback[key] ?? null;
    } catch (e) {
      console.warn('DataManager: read failed for', key, e);
      return memoryFallback[key] ?? null;
    }
  }

  function writeRaw(key, value) {
    try {
      if (storageAvailable) {
        window.localStorage.setItem(key, value);
      } else {
        memoryFallback[key] = value;
      }
    } catch (e) {
      console.warn('DataManager: write failed, falling back to memory for', key, e);
      memoryFallback[key] = value;
    }
  }

  function getJSON(key, fallback) {
    const raw = readRaw(key);
    if (raw === null) return fallback;
    try {
      return JSON.parse(raw);
    } catch (e) {
      console.warn('DataManager: JSON parse failed for', key, e);
      return fallback;
    }
  }

  function setJSON(key, value) {
    writeRaw(key, JSON.stringify(value));
  }

  // ---------------------------------------------------------------
  // Seed data
  // ---------------------------------------------------------------
  const DEPT_SEED = [
    { code: 'A', name: 'Khoa Nội', icon: 'stethoscope', avgMinutes: 6, active: true, priority: 4 },
    { code: 'B', name: 'Khoa Ngoại', icon: 'scissors', avgMinutes: 8, active: true, priority: 4 },
    { code: 'C', name: 'Khoa Nhi', icon: 'baby', avgMinutes: 7, active: true, priority: 2 },
    { code: 'D', name: 'Khoa Tim mạch', icon: 'heart-pulse', avgMinutes: 9, active: true, priority: 4 },
    { code: 'E', name: 'Khoa Tai Mũi Họng', icon: 'ear', avgMinutes: 5, active: true, priority: 4 },
    { code: 'F', name: 'Khoa Răng Hàm Mặt', icon: 'tooth', avgMinutes: 10, active: true, priority: 4 },
    { code: 'G', name: 'Khoa Mắt', icon: 'eye', avgMinutes: 6, active: true, priority: 4 },
    { code: 'H', name: 'Khoa Da liễu', icon: 'sparkles', avgMinutes: 5, active: true, priority: 4 },
    { code: 'I', name: 'Khoa Sản', icon: 'flower', avgMinutes: 12, active: true, priority: 2 },
    { code: 'J', name: 'Khoa Cấp cứu', icon: 'siren', avgMinutes: 4, active: true, priority: 1 }
  ];

  const ROOM_SEED = [
    { id: 'P01', deptCode: 'A', staffCount: 2 },
    { id: 'P02', deptCode: 'B', staffCount: 2 },
    { id: 'P03', deptCode: 'C', staffCount: 1 },
    { id: 'P04', deptCode: 'D', staffCount: 2 },
    { id: 'P05', deptCode: 'E', staffCount: 1 },
    { id: 'P06', deptCode: 'F', staffCount: 1 },
    { id: 'P07', deptCode: 'G', staffCount: 1 },
    { id: 'P08', deptCode: 'H', staffCount: 1 },
    { id: 'P09', deptCode: 'I', staffCount: 2 },
    { id: 'P10', deptCode: 'J', staffCount: 3 }
  ];

  const SERVICES = [
    { id: 'first', name: 'Khám lần đầu', price: 150000, extraMinutes: 3 },
    { id: 'return', name: 'Tái khám', price: 80000, extraMinutes: 0 },
    { id: 'appointment', name: 'Khám theo lịch hẹn', price: 100000, extraMinutes: -1 },
    { id: 'priority', name: 'Khám ưu tiên', price: 250000, extraMinutes: -2 },
    { id: 'insurance', name: 'Khám bảo hiểm', price: 0, extraMinutes: 2 },
    { id: 'service', name: 'Khám dịch vụ', price: 350000, extraMinutes: -1 }
  ];

  const FIRST_NAMES_MALE = ['Văn An', 'Văn Bình', 'Văn Cường', 'Đức Duy', 'Minh Đức', 'Quốc Huy', 'Hữu Nam', 'Thành Long', 'Anh Khoa', 'Bảo Nam'];
  const FIRST_NAMES_FEMALE = ['Thị Hoa', 'Thị Lan', 'Thị Mai', 'Ngọc Anh', 'Thu Hà', 'Thanh Thảo', 'Kim Ngân', 'Bích Ngọc', 'Diệu Linh', 'Hồng Nhung'];
  const LAST_NAMES = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Huỳnh', 'Phan', 'Vũ', 'Võ', 'Đặng', 'Bùi', 'Đỗ'];

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }
  function pick(arr) { return arr[randInt(0, arr.length - 1)]; }
  function pad(n, len) { return String(n).padStart(len, '0'); }

  function genPatientId(i) { return 'BN' + pad(i, 5); }

  function genPhone() {
    const heads = ['090', '091', '093', '094', '096', '097', '098', '032', '033', '035'];
    return pick(heads) + String(randInt(1000000, 9999999));
  }

  function genCCCD() {
    let s = '0';
    for (let i = 0; i < 11; i++) s += randInt(0, 9);
    return s;
  }

  function genDOB() {
    const y = randInt(1945, 2023);
    const m = pad(randInt(1, 12), 2);
    const d = pad(randInt(1, 28), 2);
    return `${y}-${m}-${d}`;
  }

  function seedPatients(count) {
    const list = [];
    for (let i = 1; i <= count; i++) {
      const isMale = Math.random() > 0.5;
      const name = `${pick(LAST_NAMES)} ${isMale ? pick(FIRST_NAMES_MALE) : pick(FIRST_NAMES_FEMALE)}`;
      list.push({
        id: genPatientId(i),
        fullName: name,
        dob: genDOB(),
        phone: genPhone(),
        cccd: genCCCD(),
        gender: isMale ? 'Nam' : 'Nữ',
        note: '',
        createdAt: new Date().toISOString()
      });
    }
    return list;
  }

  function seedTicketsAndHistory(patients, departments, ticketCount, historyCount) {
    const tickets = [];
    const history = [];
    const counters = {};
    departments.forEach(d => counters[d.code] = 0);

    const statuses = ['waiting', 'waiting', 'waiting', 'calling', 'serving', 'completed', 'completed', 'skipped', 'cancelled'];
    const today = new Date();

    for (let i = 0; i < ticketCount; i++) {
      const dept = pick(departments);
      counters[dept.code] += 1;
      const patient = pick(patients);
      const service = pick(SERVICES);
      const status = i < ticketCount - 12 ? pick(['completed', 'skipped', 'cancelled']) : pick(statuses);
      const createdAt = new Date(today.getTime() - randInt(0, 6 * 3600) * 1000);

      const ticket = {
        number: dept.code + pad(counters[dept.code], 3),
        deptCode: dept.code,
        patientId: patient.id,
        patientName: patient.fullName,
        patientPhone: patient.phone,
        serviceId: service.id,
        serviceName: service.name,
        status,
        priorityLevel: dept.priority,
        room: (ROOM_SEED.find(r => r.deptCode === dept.code) || {}).id || '—',
        createdAt: createdAt.toISOString(),
        calledAt: status !== 'waiting' ? new Date(createdAt.getTime() + 5 * 60000).toISOString() : null
      };
      tickets.push(ticket);

      if (['completed', 'skipped', 'cancelled'].includes(status)) {
        history.push({ ...ticket });
      }
    }

    return { tickets, history, counters };
  }

  function buildInitialData() {
    const departments = DEPT_SEED.map(d => ({ ...d }));
    const rooms = ROOM_SEED.map(r => ({ ...r }));
    const patients = seedPatients(30);
    const { tickets, history, counters } = seedTicketsAndHistory(patients, departments, 50, 20);

    const users = [
      { username: 'admin', password: '123456', role: 'admin', displayName: 'Quản trị viên' },
      { username: 'staff', password: '123456', role: 'staff', displayName: 'Nhân viên tiếp đón', deptCode: 'A', room: 'P01' }
    ];

    const settings = {
      hospitalName: 'BỆNH VIỆN ĐA KHOA ABC',
      soundEnabled: true,
      soundVolume: 0.8,
      services: SERVICES,
      counters
    };

    return { departments, rooms, patients, tickets, history, users, settings };
  }

  function seedIfNeeded() {
    if (getJSON(KEYS.SEEDED, false)) return;
    const data = buildInitialData();
    setJSON(KEYS.DEPARTMENTS, data.departments);
    setJSON(KEYS.ROOMS, data.rooms);
    setJSON(KEYS.PATIENTS, data.patients);
    setJSON(KEYS.TICKETS, data.tickets);
    setJSON(KEYS.HISTORY, data.history);
    setJSON(KEYS.USERS, data.users);
    setJSON(KEYS.SETTINGS, data.settings);
    setJSON(KEYS.CURRENT_TICKET, {});
    setJSON(KEYS.SEEDED, true);
  }

  // ---------------------------------------------------------------
  // Public API
  // ---------------------------------------------------------------
  const api = {
    KEYS,
    SERVICES,
    isStorageAvailable: () => storageAvailable,

    init() {
      seedIfNeeded();
    },

    resetSystem() {
      Object.values(KEYS).forEach(k => {
        try { window.localStorage.removeItem(k); } catch (e) { /* ignore */ }
      });
      memoryFallback = {};
      seedIfNeeded();
    },

    exportAll() {
      return {
        patients: this.getPatients(),
        departments: this.getDepartments(),
        rooms: this.getRooms(),
        tickets: this.getTickets(),
        history: this.getHistory(),
        users: this.getUsers(),
        settings: this.getSettings(),
        exportedAt: new Date().toISOString()
      };
    },

    importAll(obj) {
      if (!obj || typeof obj !== 'object') throw new Error('Dữ liệu import không hợp lệ');
      const required = ['patients', 'departments', 'rooms', 'tickets', 'history', 'users', 'settings'];
      required.forEach(k => {
        if (!(k in obj)) throw new Error(`Thiếu trường dữ liệu: ${k}`);
      });
      setJSON(KEYS.PATIENTS, obj.patients);
      setJSON(KEYS.DEPARTMENTS, obj.departments);
      setJSON(KEYS.ROOMS, obj.rooms);
      setJSON(KEYS.TICKETS, obj.tickets);
      setJSON(KEYS.HISTORY, obj.history);
      setJSON(KEYS.USERS, obj.users);
      setJSON(KEYS.SETTINGS, obj.settings);
      return true;
    },

    // ---- Departments ----
    getDepartments() { return getJSON(KEYS.DEPARTMENTS, []); },
    saveDepartments(list) { setJSON(KEYS.DEPARTMENTS, list); },
    addDepartment(dept) {
      const list = this.getDepartments();
      list.push(dept);
      this.saveDepartments(list);
      return dept;
    },
    updateDepartment(code, patch) {
      const list = this.getDepartments();
      const idx = list.findIndex(d => d.code === code);
      if (idx === -1) return null;
      list[idx] = { ...list[idx], ...patch };
      this.saveDepartments(list);
      return list[idx];
    },
    deleteDepartment(code) {
      this.saveDepartments(this.getDepartments().filter(d => d.code !== code));
    },

    // ---- Rooms ----
    getRooms() { return getJSON(KEYS.ROOMS, []); },
    saveRooms(list) { setJSON(KEYS.ROOMS, list); },
    addRoom(room) {
      const list = this.getRooms();
      list.push(room);
      this.saveRooms(list);
      return room;
    },
    updateRoom(id, patch) {
      const list = this.getRooms();
      const idx = list.findIndex(r => r.id === id);
      if (idx === -1) return null;
      list[idx] = { ...list[idx], ...patch };
      this.saveRooms(list);
      return list[idx];
    },
    deleteRoom(id) {
      this.saveRooms(this.getRooms().filter(r => r.id !== id));
    },

    // ---- Patients ----
    getPatients() { return getJSON(KEYS.PATIENTS, []); },
    savePatients(list) { setJSON(KEYS.PATIENTS, list); },
    addPatient(patient) {
      const list = this.getPatients();
      list.push(patient);
      this.savePatients(list);
      return patient;
    },
    updatePatient(id, patch) {
      const list = this.getPatients();
      const idx = list.findIndex(p => p.id === id);
      if (idx === -1) return null;
      list[idx] = { ...list[idx], ...patch };
      this.savePatients(list);
      return list[idx];
    },
    deletePatient(id) {
      this.savePatients(this.getPatients().filter(p => p.id !== id));
    },
    findPatientByPhone(phone) {
      return this.getPatients().find(p => p.phone === phone) || null;
    },

    // ---- Tickets / Queue ----
    getTickets() { return getJSON(KEYS.TICKETS, []); },
    saveTickets(list) { setJSON(KEYS.TICKETS, list); },
    getTicketByNumber(number) {
      return this.getTickets().find(t => t.number === number) || null;
    },
    addTicket(ticket) {
      const list = this.getTickets();
      list.push(ticket);
      this.saveTickets(list);
      return ticket;
    },
    updateTicket(number, patch) {
      const list = this.getTickets();
      const idx = list.findIndex(t => t.number === number);
      if (idx === -1) return null;
      list[idx] = { ...list[idx], ...patch };
      this.saveTickets(list);
      return list[idx];
    },

    nextTicketNumber(deptCode) {
      const settings = this.getSettings();
      const counters = settings.counters || {};
      const next = (counters[deptCode] || 0) + 1;
      counters[deptCode] = next;
      settings.counters = counters;
      this.saveSettings(settings);
      return deptCode + String(next).padStart(3, '0');
    },

    // ---- History ----
    getHistory() { return getJSON(KEYS.HISTORY, []); },
    saveHistory(list) { setJSON(KEYS.HISTORY, list); },
    addHistoryEntry(entry) {
      const list = this.getHistory();
      list.unshift(entry);
      this.saveHistory(list);
      return entry;
    },

    // ---- Users / Auth ----
    getUsers() { return getJSON(KEYS.USERS, []); },
    saveUsers(list) { setJSON(KEYS.USERS, list); },
    findUser(username, password) {
      return this.getUsers().find(u => u.username === username && u.password === password) || null;
    },

    getSession() { return getJSON(KEYS.SESSION, null); },
    setSession(session) { setJSON(KEYS.SESSION, session); },
    clearSession() { setJSON(KEYS.SESSION, null); },

    // ---- Settings ----
    getSettings() { return getJSON(KEYS.SETTINGS, {}); },
    saveSettings(settings) { setJSON(KEYS.SETTINGS, settings); },

    // ---- Current ticket (for the patient device that just took a number) ----
    getCurrentTicket() { return getJSON(KEYS.CURRENT_TICKET, {}); },
    setCurrentTicket(ticket) { setJSON(KEYS.CURRENT_TICKET, ticket); },

    // ---- Dark mode ----
    getDarkMode() { return getJSON(KEYS.DARK_MODE, false); },
    setDarkMode(val) { setJSON(KEYS.DARK_MODE, val); }
  };

  return api;
})();

DataManager.init();
