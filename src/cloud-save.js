import { firebaseConfig } from './firebase-config.js';
import { BACKUP_KEY, SAVE_KEY, loadRun, saveRun } from './save.js';

const SDK = 'https://www.gstatic.com/firebasejs/12.7.0/';
const LINK_KEY = 'spell-foundry.cloud-link.v1';

function readLocal() {
  const result = loadRun();
  if (!result.state) return null;
  return { state: result.state, raw: localStorage.getItem(result.recovered ? BACKUP_KEY : SAVE_KEY) };
}

function decodeCloud(raw) {
  const result = loadRun({ getItem: key => key === SAVE_KEY ? raw : null });
  if (!result.state) throw new Error('เปิดเซฟบนคลาวด์ไม่ได้');
  return result.state;
}

function linkedRevision(uid) {
  try {
    const link = JSON.parse(localStorage.getItem(LINK_KEY));
    return link?.uid === uid ? link.revision : undefined;
  } catch {
    return undefined;
  }
}

function rememberLink(uid, revision) {
  try {
    localStorage.setItem(LINK_KEY, JSON.stringify({ uid, revision }));
  } catch { /* The next visit will ask which save to use. */ }
}

export function setupCloudSave({ isHome, onRestore, describe }) {
  const panel = document.getElementById('cloud-save');
  const status = document.getElementById('cloud-status');
  const details = document.getElementById('cloud-choices');
  const login = document.getElementById('cloud-login');
  const logout = document.getElementById('cloud-logout');
  const retry = document.getElementById('cloud-retry');
  const useLocal = document.getElementById('cloud-use-local');
  const useRemote = document.getElementById('cloud-use-remote');
  if (!firebaseConfig) return { queue() {}, flush() {} };

  let auth;
  let authSdk;
  let db;
  let store;
  let user;
  let remote;
  let uploadedRaw;
  let ready = false;
  let syncing = false;
  let dirty = false;
  let timer;
  let generation = 0;
  panel.hidden = false;

  function message(text) {
    status.textContent = user?.email ? `${user.email} · ${text}` : text;
  }

  function syncedMessage() {
    const time = remote?.updatedAt?.toDate().toLocaleString('th-TH');
    message(time ? `ซิงก์ล่าสุด ${time}` : 'เชื่อมบัญชีแล้ว · จะสำรองเมื่อมีเซฟ');
  }

  function showChoices(local) {
    const cloud = remote && decodeCloud(remote.payload);
    const time = remote?.updatedAt?.toDate().toLocaleString('th-TH');
    ready = false;
    message('เลือกเซฟที่ต้องการใช้');
    details.textContent = [
      `ในเครื่อง: ${local ? describe(local.state) : 'ยังไม่มีเซฟ'}`,
      `คลาวด์: ${cloud ? describe(cloud) : 'ยังไม่มีเซฟ'}${time ? ` · ${time}` : ''}`,
    ].join(' | ');
    details.hidden = false;
    useLocal.hidden = !local;
    useRemote.hidden = !cloud;
  }

  function clearChoices() {
    details.hidden = useLocal.hidden = useRemote.hidden = true;
  }

  function retryable(error) {
    if (error.code === 'auth/unauthorized-domain') {
      message('โดเมนนี้ยังไม่ได้รับอนุญาตให้เข้าสู่ระบบ Google');
    } else if (error.code === 'auth/popup-blocked') {
      message('เบราว์เซอร์บล็อกหน้าต่าง Google · เปิดด้วยเบราว์เซอร์หลักแล้วลองใหม่');
    } else {
      message('เชื่อมต่อหรือซิงก์ไม่สำเร็จ · ลองอีกครั้ง');
    }
    retry.hidden = false;
  }

  const reference = uid => store.doc(db, 'spellFoundrySaves', uid);

  async function check() {
    if (!user || syncing) return;
    const token = generation;
    ready = false;
    syncing = true;
    retry.hidden = true;
    clearChoices();
    message('กำลังตรวจเซฟบนคลาวด์…');
    try {
      const snapshot = await store.getDocFromServer(reference(user.uid));
      if (generation !== token) return;
      remote = snapshot.data() ?? null;
      if (remote) decodeCloud(remote.payload);
      const local = readLocal();
      if ((!remote && !local) || (remote && local &&
          (remote.payload === local.raw || linkedRevision(user.uid) === remote.revision))) {
        if (remote) rememberLink(user.uid, remote.revision);
        uploadedRaw = remote?.payload;
        ready = true;
        syncedMessage();
        dirty = Boolean(local && local.raw !== uploadedRaw);
      } else {
        showChoices(local);
      }
    } catch (error) {
      if (generation === token) retryable(error);
    } finally {
      if (generation === token) {
        syncing = false;
        if (ready && dirty) queue();
      }
    }
  }

  async function flush() {
    clearTimeout(timer);
    timer = undefined;
    if (!ready || !dirty || syncing || !user) return;
    const token = generation;
    const uid = user.uid;
    syncing = true;
    dirty = false;
    try {
      const local = readLocal();
      if (!local || local.raw === uploadedRaw) return;
      const revision = crypto.randomUUID();
      const expected = remote?.revision ?? null;
      const ref = reference(uid);
      const written = await store.runTransaction(db, async transaction => {
        const current = await transaction.get(ref);
        if (generation !== token || (current.data()?.revision ?? null) !== expected) return false;
        transaction.set(ref, { payload: local.raw, revision, updatedAt: store.serverTimestamp() });
        return true;
      });
      if (generation !== token) return;
      if (!written) {
        syncing = false;
        await check();
        return;
      }
      remote = { payload: local.raw, revision, updatedAt: store.Timestamp.now() };
      uploadedRaw = local.raw;
      rememberLink(uid, revision);
      retry.hidden = true;
      syncedMessage();
    } catch (error) {
      if (generation === token) {
        ready = false;
        dirty = true;
        retryable(error);
      }
    } finally {
      if (generation === token) {
        syncing = false;
        if (ready && dirty) queue();
      }
    }
  }

  function queue() {
    dirty = true;
    if (!ready || syncing || timer !== undefined) return;
    timer = setTimeout(flush, 1500);
  }

  useLocal.addEventListener('click', () => {
    if (!isHome() || syncing || !user) return;
    clearChoices();
    uploadedRaw = undefined;
    ready = true;
    dirty = true;
    message('กำลังสำรองเซฟในเครื่อง…');
    void flush();
  });

  useRemote.addEventListener('click', () => {
    if (!isHome() || syncing || !remote || !user) return;
    try {
      const state = decodeCloud(remote.payload);
      const result = saveRun(state);
      if (!result.ok) {
        message(result.error);
        return;
      }
      uploadedRaw = localStorage.getItem(SAVE_KEY);
      rememberLink(user.uid, remote.revision);
      dirty = false;
      ready = true;
      clearChoices();
      syncedMessage();
      onRestore();
    } catch (error) {
      retryable(error);
    }
  });

  async function connect() {
    login.disabled = true;
    retry.hidden = true;
    message('กำลังโหลดระบบเซฟบนคลาวด์…');
    try {
      const [appSdk, sdk, firestore] = await Promise.all([
        import(SDK + 'firebase-app.js'),
        import(SDK + 'firebase-auth.js'),
        import(SDK + 'firebase-firestore.js'),
      ]);
      authSdk = sdk;
      store = firestore;
      const app = appSdk.initializeApp(firebaseConfig);
      auth = authSdk.getAuth(app);
      db = store.getFirestore(app);
      authSdk.onAuthStateChanged(auth, next => {
        generation += 1;
        clearTimeout(timer);
        timer = undefined;
        user = next;
        remote = null;
        uploadedRaw = undefined;
        ready = syncing = dirty = false;
        login.hidden = Boolean(user);
        logout.hidden = !user;
        login.disabled = false;
        retry.hidden = true;
        clearChoices();
        if (user) void check();
        else message('สำรองความคืบหน้าด้วยบัญชี Google');
      });
    } catch (error) {
      retryable(error);
    }
  }

  login.addEventListener('click', async () => {
    if (!auth) return;
    login.disabled = true;
    try {
      await authSdk.signInWithPopup(auth, new authSdk.GoogleAuthProvider());
    } catch (error) {
      if (error.code !== 'auth/popup-closed-by-user') retryable(error);
    } finally {
      login.disabled = false;
    }
  });
  logout.addEventListener('click', async () => {
    if (syncing) {
      message('กำลังติดต่อคลาวด์ · รอสักครู่แล้วลองใหม่');
      return;
    }
    try {
      if (ready && dirty) await flush();
      await authSdk.signOut(auth);
    } catch (error) {
      retryable(error);
    }
  });
  retry.addEventListener('click', () => {
    if (user) void check();
    else if (!auth) void connect();
    else login.click();
  });
  window.addEventListener('online', () => { if (user && !ready && !retry.hidden) void check(); });
  void connect();
  return { queue, flush };
}
