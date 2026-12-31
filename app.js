import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  addDoc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// 1. PASTE YOUR FIREBASE CONFIG HERE
const firebaseConfig = {
  apiKey: "PASTE_YOUR_API_KEY",
  authDomain: "PASTE_YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "PASTE_YOUR_PROJECT_ID",
  storageBucket: "PASTE_YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "PASTE_YOUR_SENDER_ID",
  appId: "PASTE_YOUR_APP_ID"
};

const ADMIN_PIN = "2027"; // Change to your secret Admin PIN
const SESSION_NIC_KEY = "sft_rane_active_nic";
const ADMIN_AUTH_KEY = "sft_rane_admin_ok";

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// ==========================================
// CLICK RIPPLE ANIMATION ON ALL .click-anim
// ==========================================
document.addEventListener("pointerdown", (e) => {
  const target = e.target.closest(".click-anim");
  if (!target) return;
  const rect = target.getBoundingClientRect();
  const ripple = document.createElement("span");
  ripple.className = "ripple-wave";
  const size = Math.max(rect.width, rect.height);
  ripple.style.width = `${size}px`;
  ripple.style.height = `${size}px`;
  ripple.style.left = `${e.clientX - rect.left - size / 2}px`;
  ripple.style.top = `${e.clientY - rect.top - size / 2}px`;
  target.appendChild(ripple);
  setTimeout(() => ripple.remove(), 620);
});

// ==========================================
// HELPERS: IMAGE COMPRESS, YT & DRIVE PARSERS, 30-DAY MATH
// ==========================================
function compressImageToBase64(file, maxSize = 240, quality = 0.72) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let w = img.width;
        let h = img.height;
        if (w > h && w > maxSize) {
          h = Math.round((h * maxSize) / w);
          w = maxSize;
        } else if (h >= w && h > maxSize) {
          w = Math.round((w * maxSize) / h);
          h = maxSize;
        }
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = reject;
      img.src = ev.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function buildNoCookieEmbedUrl(rawInput) {
  const str = (rawInput || "").trim();
  const listMatch = str.match(/[?&]list=([a-zA-Z0-9_-]+)/);
  if (listMatch) {
    return `https://www.youtube-nocookie.com/embed/videoseries?list=${listMatch[1]}&rel=0`;
  }
  if (/^PL[a-zA-Z0-9_-]+/.test(str)) {
    return `https://www.youtube-nocookie.com/embed/videoseries?list=${str}&rel=0`;
  }
  const videoMatch =
    str.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{6,})/) ||
    str.match(/^([a-zA-Z0-9_-]{8,15})$/);
  const vid = videoMatch ? videoMatch[1] : str;
  return `https://www.youtube-nocookie.com/embed/${vid}?rel=0`;
}

function buildDrivePreviewUrl(driveUrl) {
  const str = (driveUrl || "").trim();
  const fileMatch = str.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) || str.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (fileMatch) {
    return `https://drive.google.com/file/d/${fileMatch[1]}/preview`;
  }
  return str;
}

function getActive30DaySlot(startTimestamp, totalParts) {
  if (!startTimestamp) return null;
  const startMs = typeof startTimestamp.toMillis === "function" ? startTimestamp.toMillis() : Number(startTimestamp);
  if (!startMs) return null;
  const elapsedDays = Math.floor((Date.now() - startMs) / (1000 * 60 * 60 * 24));
  const currentPart = Math.floor(elapsedDays / 30) + 1;
  if (currentPart < 1 || currentPart > totalParts) return null;
  const dayInCurrentPart = (elapsedDays % 30) + 1;
  return { currentPart, dayInCurrentPart, elapsedDays };
}

// ==========================================
// PAGE 1: INDEX.HTML (LOGIN & REGISTER)
// ==========================================
if (document.getElementById("loginForm")) {
  const tabLoginBtn = document.getElementById("tabLoginBtn");
  const tabRegisterBtn = document.getElementById("tabRegisterBtn");
  const loginForm = document.getElementById("loginForm");
  const registerForm = document.getElementById("registerForm");
  const statusMsg = document.getElementById("statusMsg");
  const lockedBanner = document.getElementById("lockedBanner");
  const lockedReasonText = document.getElementById("lockedReasonText");
  const regPhotoInput = document.getElementById("regPhoto");
  const photoPreviewBox = document.getElementById("photoPreviewBox");
  const photoPreviewImg = document.getElementById("photoPreviewImg");
  const clearPhotoBtn = document.getElementById("clearPhotoBtn");

  let compressedPhotoBase64 = "";

  const showMsg = (text, isError = false) => {
    statusMsg.textContent = text;
    statusMsg.className = isError ? "alert-box alert-danger" : "alert-box";
  };

  tabLoginBtn.addEventListener("click", () => {
    tabLoginBtn.classList.add("active");
    tabRegisterBtn.classList.remove("active");
    loginForm.classList.remove("hidden");
    registerForm.classList.add("hidden");
    statusMsg.classList.add("hidden");
  });

  tabRegisterBtn.addEventListener("click", () => {
    tabRegisterBtn.classList.add("active");
    tabLoginBtn.classList.remove("active");
    registerForm.classList.remove("hidden");
    loginForm.classList.add("hidden");
    statusMsg.classList.add("hidden");
  });

  regPhotoInput.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) {
      compressedPhotoBase64 = "";
      photoPreviewBox.classList.add("hidden");
      return;
    }
    compressedPhotoBase64 = await compressImageToBase64(file);
    photoPreviewImg.src = compressedPhotoBase64;
    photoPreviewBox.classList.remove("hidden");
  });

  clearPhotoBtn.addEventListener("click", () => {
    compressedPhotoBase64 = "";
    regPhotoInput.value = "";
    photoPreviewBox.classList.add("hidden");
  });

  // Check if previous session NIC was locked
  const savedNic = sessionStorage.getItem(SESSION_NIC_KEY);
  if (savedNic) {
    const snap = await getDoc(doc(db, "students", savedNic.trim().toUpperCase()));
    if (snap.exists() && snap.data().isLocked) {
      lockedBanner.classList.remove("hidden");
      lockedReasonText.textContent = `NIC (${snap.data().nic}) Lock වී ඇත. හේතුව: ${snap.data().lockReason || "Security violation"}. Admin unlock කරනකල් ඇතුළු විය නොහැක.`;
    }
  }

  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const nic = document.getElementById("loginNic").value.trim().toUpperCase();
    if (!nic) return;

    try {
      const ref = doc(db, "students", nic);
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        showMsg("මෙම NIC අංකය Register කර නැත. කරුණාකර Register tab එකෙන් ලියාපදිංචි වන්න.", true);
        return;
      }
      const data = snap.data();
      if (data.isLocked) {
        lockedBanner.classList.remove("hidden");
        lockedReasonText.textContent = `ගිණුම Lock වී ඇත (${data.lockReason || "Security lock"}). Admin unlock කරනකල් log විය නොහැක.`;
        return;
      }
      sessionStorage.setItem(SESSION_NIC_KEY, nic);
      window.location.href = "dashboard.html";
    } catch (err) {
      showMsg(`Login error: ${err.message}`, true);
    }
  });

  registerForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = document.getElementById("regName").value.trim();
    const nic = document.getElementById("regNic").value.trim().toUpperCase();
    const district = document.getElementById("regDistrict").value;
    const examYear = document.getElementById("regExamYear").value;

    if (!name || !nic || !district || !examYear) return;

    try {
      const ref = doc(db, "students", nic);
      const existing = await getDoc(ref);
      if (existing.exists()) {
        showMsg("මෙම NIC අංකය දැනටමත් ලියාපදිංචි කර ඇත. Login tab එක භාවිතා කරන්න.", true);
        return;
      }

      await setDoc(ref, {
        name,
        nic,
        district,
        examYear,
        photoData: compressedPhotoBase64 || "",
        isLocked: false,
        lockReason: "",
        pack1YearStart: null,
        pack6MonthStart: null,
        unlockedLessons: [],
        createdAt: serverTimestamp()
      });

      sessionStorage.setItem(SESSION_NIC_KEY, nic);
      window.location.href = "dashboard.html";
    } catch (err) {
      showMsg(`Register error: ${err.message}`, true);
    }
  });
}

// ==========================================
// PAGE 2: DASHBOARD.HTML
// ==========================================
if (document.getElementById("mainDashboardView")) {
  const nic = sessionStorage.getItem(SESSION_NIC_KEY);
  if (!nic) {
    window.location.href = "index.html";
  }

  let currentStudent = null;
  let contentItems = [];
  let selectedPackTab = "year1";
  let selectedTop7Year = "2027";
  let watermarkTimer = null;
  let isLockingNow = false;

  const mainView = document.getElementById("mainDashboardView");
  const lessonsView = document.getElementById("lessonsView");
  const discussionsView = document.getElementById("discussionsView");
  const papersView = document.getElementById("papersView");
  const noticesView = document.getElementById("noticesView");

  const videoModal = document.getElementById("videoModal");
  const ytPlayerFrame = document.getElementById("ytPlayerFrame");
  const movingNicWatermark = document.getElementById("movingNicWatermark");
  const pdfModal = document.getElementById("pdfModal");
  const pdfFrame = document.getElementById("pdfFrame");

  function showView(viewId) {
    [mainView, lessonsView, discussionsView, papersView, noticesView].forEach((v) => v.classList.add("hidden"));
    document.getElementById(viewId).classList.remove("hidden");

    // Monthly effects ONLY on main dashboard
    const effectsLayer = document.getElementById("monthlyEffectsLayer");
    if (viewId === "mainDashboardView") {
      effectsLayer.classList.remove("hidden");
    } else {
      effectsLayer.classList.add("hidden");
    }
  }

  document.querySelectorAll(".btn-back").forEach((btn) => {
    btn.addEventListener("click", () => showView(btn.dataset.back));
  });

  document.getElementById("logoutBtn").addEventListener("click", () => {
    sessionStorage.removeItem(SESSION_NIC_KEY);
    window.location.href = "index.html";
  });

  // AUTO-LOCK SECURITY TRIGGER (Screenshot shortcuts, PrintScreen, DevTools, Tab/Window Switch)
  async function triggerAutoLock(reason) {
    if (!nic || isLockingNow) return;
    isLockingNow = true;
    try {
      await updateDoc(doc(db, "students", nic), {
        isLocked: true,
        lockReason: reason,
        lockedAt: serverTimestamp()
      });
    } catch (_) {}
    sessionStorage.removeItem(SESSION_NIC_KEY);
    window.location.href = "index.html";
  }

  document.addEventListener("contextmenu", (e) => e.preventDefault());

  document.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if (
      e.key === "PrintScreen" ||
      k === "f12" ||
      (e.ctrlKey && e.shiftKey && ["i", "j", "c", "s"].includes(k)) ||
      (e.metaKey && e.shiftKey && ["3", "4", "5", "s"].includes(k)) ||
      (e.ctrlKey && ["u", "s", "p"].includes(k))
    ) {
      e.preventDefault();
      triggerAutoLock(`Blocked shortcut: ${e.key}`);
    }
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && currentStudent && !currentStudent.isLocked) {
      triggerAutoLock("Tab switch / Screen capture / Window hidden detected");
    }
  });

  // MONTHLY EFFECTS ON MAIN DASHBOARD ONLY (Dec snow, Jan 2027 moving Happy New Year, Feb Flag -> Heart rain)
  function initMonthlyDashboardEffects() {
    const layer = document.getElementById("monthlyEffectsLayer");
    layer.innerHTML = "";
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1; // 1=Jan, 2=Feb, 12=Dec

    if (month === 12) {
      // December Snowfall
      for (let i = 0; i < 26; i++) {
        const flake = document.createElement("div");
        flake.className = "falling-particle";
        flake.textContent = "❄️";
        flake.style.left = `${Math.random() * 98}vw`;
        flake.style.fontSize = `${12 + Math.random() * 14}px`;
        flake.style.animationDuration = `${7 + Math.random() * 7}s`;
        flake.style.animationDelay = `${Math.random() * 5}s`;
        layer.appendChild(flake);
      }
    } else if (year === 2027 && month === 1) {
      // January 2027 moving "Happy New Year" text across dashboard
      for (let i = 0; i < 4; i++) {
        const bannerText = document.createElement("div");
        bannerText.className = "ny-drift-text";
        bannerText.textContent = "✨ Happy New Year 2027 ✨";
        bannerText.style.animationDelay = `${i * 3.2}s`;
        bannerText.style.top = `${10 + i * 18}%`;
        layer.appendChild(bannerText);
      }
    } else if (month === 2) {
      // February: Display National Flag first, then Heart Rain
      const flagBox = document.createElement("div");
      flagBox.className = "flag-splash-banner";
      flagBox.innerHTML = `<span class="flag-emoji-big">🇱🇰</span><div><strong>Happy Independence Day!</strong><br><small>SFT RANE • February</small></div>`;
      document.body.appendChild(flagBox);
      setTimeout(() => flagBox.remove(), 5600);

      for (let i = 0; i < 24; i++) {
        const heart = document.createElement("div");
        heart.className = "falling-particle";
        heart.textContent = "💖";
        heart.style.left = `${Math.random() * 98}vw`;
        heart.style.fontSize = `${14 + Math.random() * 14}px`;
        heart.style.animationDuration = `${6 + Math.random() * 6}s`;
        heart.style.animationDelay = `${1.5 + Math.random() * 5}s`;
        layer.appendChild(heart);
      }
    }
  }

  initMonthlyDashboardEffects();

  // MOVING NIC WATERMARK INSIDE VIDEO STAGE (WORKS IN FULLSCREEN TOO)
  function startMovingNicWatermark(studentNic) {
    movingNicWatermark.textContent = `SFT RANE • NIC: ${studentNic}`;
    if (watermarkTimer) clearInterval(watermarkTimer);

    const moveOnce = () => {
      const topPct = 8 + Math.random() * 74;
      const leftPct = 6 + Math.random() * 68;
      movingNicWatermark.style.top = `${topPct}%`;
      movingNicWatermark.style.left = `${leftPct}%`;
    };
    moveOnce();
    watermarkTimer = setInterval(moveOnce, 3200);
  }

  function openSecureVideo(title, rawUrlOrId) {
    document.getElementById("videoModalTitle").textContent = title;
    ytPlayerFrame.src = buildNoCookieEmbedUrl(rawUrlOrId);
    startMovingNicWatermark(currentStudent.nic);
    videoModal.classList.remove("hidden");
  }

  document.getElementById("closeVideoModalBtn").addEventListener("click", () => {
    ytPlayerFrame.src = "";
    if (watermarkTimer) clearInterval(watermarkTimer);
    videoModal.classList.add("hidden");
  });

  document.getElementById("closePdfModalBtn").addEventListener("click", () => {
    pdfFrame.src = "";
    pdfModal.classList.add("hidden");
  });

  // REAL-TIME STUDENT PROFILE LISTENER
  onSnapshot(doc(db, "students", nic), (snap) => {
    if (!snap.exists()) return;
    currentStudent = snap.data();
    if (currentStudent.isLocked) {
      triggerAutoLock(currentStudent.lockReason || "Locked by Admin");
      return;
    }

    document.getElementById("studentNameDisplay").textContent = currentStudent.name;
    document.getElementById("studentNicDisplay").textContent = currentStudent.nic;
    document.getElementById("studentBatchBadge").textContent = currentStudent.examYear;
    document.getElementById("heroStudentName").textContent = currentStudent.name;
    document.getElementById("heroDistrict").textContent = currentStudent.district;
    document.getElementById("heroYear").textContent = currentStudent.examYear;
    document.getElementById("heroNic").textContent = currentStudent.nic;

    if (!lessonsView.classList.contains("hidden")) {
      renderLessonsHub();
    }
  });

  // REAL-TIME CONTENT LISTENER (Lessons, Paper Discussion Dynamic Buttons, Papers Dynamic Buttons)
  onSnapshot(collection(db, "content"), (snap) => {
    contentItems = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    renderDynamicDiscussions();
    renderDynamicPapers();
    if (!lessonsView.classList.contains("hidden")) {
      renderLessonsHub();
    }
  });

  // LESSONS HUB (1 Year Pack 12 auto-30d, 6 Month Pack 6 auto-30d, All Lessons 25 individual)
  document.getElementById("btnOpenLessons").addEventListener("click", () => {
    showView("lessonsView");
    renderLessonsHub();
  });

  document.querySelectorAll(".pack-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".pack-tab").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      selectedPackTab = tab.dataset.pack;
      renderLessonsHub();
    });
  });

  function renderLessonsHub() {
    if (!currentStudent) return;
    const banner = document.getElementById("packStatusBanner");
    const grid = document.getElementById("lessonsPartsGrid");
    grid.innerHTML = "";

    if (selectedPackTab === "year1") {
      const slot = getActive30DaySlot(currentStudent.pack1YearStart, 12);
      banner.innerHTML = slot
        ? `<strong>1 Year Pack Active:</strong> දැනට Unlock වී ඇත්තේ <strong>Part ${slot.currentPart} / 12</strong> (Day ${slot.dayInCurrentPart} of 30). 30 දිනකට පසු පෙර කොටස Lock වී ඊළඟ කොටස Auto Unlock වේ.`
        : `<strong>1 Year Pack Inactive:</strong> Admin විසින් 1 Year Pack එක active කර නැත.`;

      for (let i = 1; i <= 12; i++) {
        const isOpen = slot && slot.currentPart === i;
        const item = contentItems.find((c) => c.type === "year1" && Number(c.index) === i);
        const card = document.createElement("button");
        card.type = "button";
        card.className = `part-tile click-anim ${isOpen ? "" : "locked"}`;
        card.innerHTML = `
          <span class="part-status ${isOpen ? "status-open" : "status-locked"}">${isOpen ? "🔓 UNLOCKED (30d)" : "🔒 LOCKED"}</span>
          <strong>Part ${i}: ${item?.title || `Month ${i}`}</strong>
        `;
        card.addEventListener("click", () => {
          if (!isOpen) return;
          if (!item?.url) return alert("මෙම කොටසට තවම link එකක් දමා නැත.");
          openSecureVideo(`1 Year Pack • Part ${i} - ${item.title || ""}`, item.url);
        });
        grid.appendChild(card);
      }
    } else if (selectedPackTab === "month6") {
      const slot = getActive30DaySlot(currentStudent.pack6MonthStart, 6);
      banner.innerHTML = slot
        ? `<strong>6 Month Pack Active:</strong> දැනට Unlock වී ඇත්තේ <strong>Part ${slot.currentPart} / 6</strong> (Day ${slot.dayInCurrentPart} of 30). 30 දිනකට පසු පෙර කොටස Lock වී ඊළඟ කොටස Auto Unlock වේ.`
        : `<strong>6 Month Pack Inactive:</strong> Admin විසින් 6 Month Pack එක active කර නැත.`;

      for (let i = 1; i <= 6; i++) {
        const isOpen = slot && slot.currentPart === i;
        const item = contentItems.find((c) => c.type === "month6" && Number(c.index) === i);
        const card = document.createElement("button");
        card.type = "button";
        card.className = `part-tile click-anim ${isOpen ? "" : "locked"}`;
        card.innerHTML = `
          <span class="part-status ${isOpen ? "status-open" : "status-locked"}">${isOpen ? "🔓 UNLOCKED (30d)" : "🔒 LOCKED"}</span>
          <strong>Part ${i}: ${item?.title || `Month ${i}`}</strong>
        `;
        card.addEventListener("click", () => {
          if (!isOpen) return;
          if (!item?.url) return alert("මෙම කොටසට තවම link එකක් දමා නැත.");
          openSecureVideo(`6 Month Pack • Part ${i} - ${item.title || ""}`, item.url);
        });
        grid.appendChild(card);
      }
    } else {
      // All Lessons (25 parts individually unlocked by Admin)
      const unlockedArr = Array.isArray(currentStudent.unlockedLessons) ? currentStudent.unlockedLessons.map(Number) : [];
      banner.innerHTML = `<strong>All Lessons (25):</strong> Admin විසින් ඔබට වෙන වෙනම Unlock කර ඇති පාඩම්: <strong>${unlockedArr.length ? unlockedArr.join(", ") : "None"}</strong>`;

      for (let i = 1; i <= 25; i++) {
        const isOpen = unlockedArr.includes(i);
        const item = contentItems.find((c) => c.type === "all25" && Number(c.index) === i);
        const card = document.createElement("button");
        card.type = "button";
        card.className = `part-tile click-anim ${isOpen ? "" : "locked"}`;
        card.innerHTML = `
          <span class="part-status ${isOpen ? "status-open" : "status-locked"}">${isOpen ? "🔓 UNLOCKED" : "🔒 LOCKED"}</span>
          <strong>Lesson ${i}: ${item?.title || `Lesson ${i}`}</strong>
        `;
        card.addEventListener("click", () => {
          if (!isOpen) return;
          if (!item?.url) return alert("මෙම පාඩමට තවම link එකක් දමා නැත.");
          openSecureVideo(`Lesson ${i} - ${item.title || ""}`, item.url);
        });
        grid.appendChild(card);
      }
    }
  }

  // DYNAMIC PAPER DISCUSSION BUTTONS
  document.getElementById("btnOpenDiscussions").addEventListener("click", () => {
    showView("discussionsView");
    renderDynamicDiscussions();
  });

  function renderDynamicDiscussions() {
    const grid = document.getElementById("discussionButtonsGrid");
    if (!grid) return;
    grid.innerHTML = "";
    const batch = currentStudent?.examYear;
    const list = contentItems.filter(
      (c) => c.type === "discussion" && (!batch || c.examYear === "ALL" || c.examYear === batch)
    );
    if (!list.length) {
      grid.innerHTML = `<p class="brand-sub">දැනට Paper Discussion videos එකතු කර නැත.</p>`;
      return;
    }
    list.forEach((d) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "dyn-btn click-anim";
      btn.innerHTML = `<span class="part-status status-open">▶ UNLISTED VIDEO</span><strong>${d.title}</strong><small>${d.examYear}</small>`;
      btn.addEventListener("click", () => openSecureVideo(d.title, d.url));
      grid.appendChild(btn);
    });
  }

  // DYNAMIC PAPERS BUTTONS (GOOGLE DRIVE PDF)
  document.getElementById("btnOpenPapers").addEventListener("click", () => {
    showView("papersView");
    renderDynamicPapers();
  });

  function renderDynamicPapers() {
    const grid = document.getElementById("paperButtonsGrid");
    if (!grid) return;
    grid.innerHTML = "";
    const batch = currentStudent?.examYear;
    const list = contentItems.filter(
      (c) => c.type === "paper" && (!batch || c.examYear === "ALL" || c.examYear === batch)
    );
    if (!list.length) {
      grid.innerHTML = `<p class="brand-sub">දැනට Papers එකතු කර නැත.</p>`;
      return;
    }
    list.forEach((p) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "dyn-btn click-anim";
      btn.innerHTML = `<span class="part-status status-open">📄 GOOGLE DRIVE PDF</span><strong>${p.title}</strong><small>${p.examYear}</small>`;
      btn.addEventListener("click", () => {
        document.getElementById("pdfModalTitle").textContent = p.title;
        pdfFrame.src = buildDrivePreviewUrl(p.url);
        pdfModal.classList.remove("hidden");
      });
      grid.appendChild(btn);
    });
  }

  // WEEKLY TOP 7 LEADERBOARD (2027 / 2028 / 2029)
  document.querySelectorAll(".year-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".year-tab").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      selectedTop7Year = tab.dataset.year;
      loadTop7ForYear(selectedTop7Year);
    });
  });

  let unsubTop7 = null;
  function loadTop7ForYear(yr) {
    if (unsubTop7) unsubTop7();
    unsubTop7 = onSnapshot(doc(db, "top7", yr), async (snap) => {
      const grid = document.getElementById("top7Grid");
      grid.innerHTML = "";
      const list = snap.exists() && Array.isArray(snap.data().entries) ? snap.data().entries.slice(0, 7) : [];
      if (!list.length) {
        grid.innerHTML = `<p class="brand-sub">${yr} batch එකට මෙම සතියේ Top 7 ලකුණු තවම publish කර නැත.</p>`;
        return;
      }

      for (let i = 0; i < list.length; i++) {
        const entry = list[i];
        let photo = entry.photoData || "";
        if (!photo && entry.nic) {
          const stSnap = await getDoc(doc(db, "students", entry.nic.trim().toUpperCase()));
          if (stSnap.exists() && stSnap.data().photoData) {
            photo = stSnap.data().photoData;
          }
        }
        const card = document.createElement("div");
        card.className = "top7-card";
        const avatarHtml = photo
          ? `<img src="${photo}" alt="${entry.name}" class="top7-photo" />`
          : `<div class="top7-empty-photo-box" title="No Photo"></div>`;
        card.innerHTML = `
          <span class="rank-tag">#${i + 1}</span>
          ${avatarHtml}
          <div class="top7-name">${entry.name || "Student"}</div>
          <div class="top7-marks">${entry.marks ?? 0} Marks</div>
        `;
        grid.appendChild(card);
      }
    });
  }
  loadTop7ForYear(selectedTop7Year);

  // READ-ONLY LIVE CLASS & NOTICES + REAL-TIME NOTIFICATION BADGE & TOAST
  const notifBadge = document.getElementById("notifBadge");
  const liveToast = document.getElementById("liveToast");
  let initialNoticesLoaded = false;
  let unreadCount = 0;

  document.getElementById("openNoticesBtn").addEventListener("click", () => {
    unreadCount = 0;
    notifBadge.classList.add("hidden");
    liveToast.classList.add("hidden");
    showView("noticesView");
  });

  document.getElementById("toastViewBtn").addEventListener("click", () => {
    unreadCount = 0;
    notifBadge.classList.add("hidden");
    liveToast.classList.add("hidden");
    showView("noticesView");
  });

  const qNotices = query(collection(db, "announcements"), orderBy("createdAt", "desc"));
  onSnapshot(qNotices, (snap) => {
    const feed = document.getElementById("noticesList");
    feed.innerHTML = "";
    const batch = currentStudent?.examYear;
    const docs = snap.docs.map((d) => ({ id: d.id, ...d.data() })).filter(
      (n) => !batch || n.examYear === "ALL" || n.examYear === batch
    );

    if (!initialNoticesLoaded) {
      initialNoticesLoaded = true;
    } else if (snap.docChanges().some((ch) => ch.type === "added")) {
      const newest = docs[0];
      if (newest && noticesView.classList.contains("hidden")) {
        unreadCount += 1;
        notifBadge.textContent = String(unreadCount);
        notifBadge.classList.remove("hidden");
        document.getElementById("toastMessageText").textContent = newest.message;
        liveToast.classList.remove("hidden");
      }
    }

    if (!docs.length) {
      feed.innerHTML = `<p class="brand-sub">Notices නොමැත.</p>`;
      return;
    }

    docs.forEach((n) => {
      const card = document.createElement("div");
      card.className = "notice-card";
      card.innerHTML = `
        <span class="batch-pill">${n.examYear}</span>
        <p style="margin-top:6px;">${n.message}</p>
        ${n.liveLink ? `<a href="${n.liveLink}" target="_blank" rel="noopener noreferrer" class="notice-link-btn">🔴 Join Live Class</a>` : ""}
      `;
      feed.appendChild(card);
    });
  });
}

// ==========================================
// PAGE 3: ADMIN.HTML
// ==========================================
if (document.getElementById("adminPinForm")) {
  const adminGate = document.getElementById("adminGate");
  const adminPanelMain = document.getElementById("adminPanelMain");
  const adminToast = document.getElementById("adminToast");

  const showAdminToast = (msg) => {
    adminToast.textContent = msg;
    adminToast.className = "alert-box";
    setTimeout(() => adminToast.classList.add("hidden"), 3200);
  };

  if (sessionStorage.getItem(ADMIN_AUTH_KEY) === "1") {
    adminGate.classList.add("hidden");
    adminPanelMain.classList.remove("hidden");
  }

  document.getElementById("adminPinForm").addEventListener("submit", (e) => {
    e.preventDefault();
    if (document.getElementById("adminPinInput").value === ADMIN_PIN) {
      sessionStorage.setItem(ADMIN_AUTH_KEY, "1");
      adminGate.classList.add("hidden");
      adminPanelMain.classList.remove("hidden");
    } else {
      alert("Wrong Admin PIN!");
    }
  });

  document.getElementById("adminLockToggleBtn").addEventListener("click", () => {
    sessionStorage.removeItem(ADMIN_AUTH_KEY);
    adminPanelMain.classList.add("hidden");
    adminGate.classList.remove("hidden");
  });

  // 1. Broadcast Live Link / Read-Only Notice
  document.getElementById("broadcastForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const examYear = document.getElementById("noticeBatch").value;
    const liveLink = document.getElementById("noticeLiveLink").value.trim();
    const message = document.getElementById("noticeText").value.trim();
    await addDoc(collection(db, "announcements"), { examYear, liveLink, message, createdAt: serverTimestamp() });
    document.getElementById("broadcastForm").reset();
    showAdminToast("Live / Notice එක ළමයින්ට යවන ලදී!");
  });

  // 2 & 3. Dynamic Paper Discussion & Google Drive PDF Buttons
  document.getElementById("addDiscussionForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const title = document.getElementById("discTitle").value.trim();
    const url = document.getElementById("discYtUrl").value.trim();
    const examYear = document.getElementById("discYear").value;
    await addDoc(collection(db, "content"), { type: "discussion", title, url, examYear, createdAt: serverTimestamp() });
    e.target.reset();
    showAdminToast("අලුත් Paper Discussion button එක හැදුණා!");
  });

  document.getElementById("addPaperForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const title = document.getElementById("paperTitle").value.trim();
    const url = document.getElementById("paperDriveUrl").value.trim();
    const examYear = document.getElementById("paperYear").value;
    await addDoc(collection(db, "content"), { type: "paper", title, url, examYear, createdAt: serverTimestamp() });
    e.target.reset();
    showAdminToast("අලුත් PDF Paper button එක හැදුණා!");
  });

  onSnapshot(collection(db, "content"), (snap) => {
    const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    const discList = document.getElementById("adminDiscussionsList");
    const paperList = document.getElementById("adminPapersList");
    discList.innerHTML = "";
    paperList.innerHTML = "";

    items.filter((i) => i.type === "discussion").forEach((d) => {
      const row = document.createElement("div");
      row.className = "admin-item-row";
      row.innerHTML = `<span><strong>${d.title}</strong> (${d.examYear})</span><button class="btn-danger-sm click-anim">Delete</button>`;
      row.querySelector("button").addEventListener("click", () => deleteDoc(doc(db, "content", d.id)));
      discList.appendChild(row);
    });

    items.filter((i) => i.type === "paper").forEach((p) => {
      const row = document.createElement("div");
      row.className = "admin-item-row";
      row.innerHTML = `<span><strong>${p.title}</strong> (${p.examYear})</span><button class="btn-danger-sm click-anim">Delete</button>`;
      row.querySelector("button").addEventListener("click", () => deleteDoc(doc(db, "content", p.id)));
      paperList.appendChild(row);
    });
  });

  // 4. Save Lesson Part Link (year1 1-12, month6 1-6, all25 1-25)
  document.getElementById("saveLessonLinkBtn").addEventListener("click", async () => {
    const type = document.getElementById("lessonPackType").value;
    const index = Number(document.getElementById("lessonPartNum").value);
    const title = document.getElementById("lessonPartTitle").value.trim();
    const url = document.getElementById("lessonYtLink").value.trim();
    if (!title || !url) return alert("Title සහ URL/ID දෙකම දාන්න.");
    const docId = `${type}_${index}`;
    await setDoc(doc(db, "content", docId), { type, index, title, url, updatedAt: serverTimestamp() });
    showAdminToast(`Saved ${docId}!`);
  });

  // 5. Students Table, Unlock, 30-Day Pack Activation & 25-Lesson Editor
  let allStudents = [];
  let active25Student = null;

  const yearFilter = document.getElementById("adminYearFilter");
  yearFilter.addEventListener("change", renderStudentsTable);

  onSnapshot(collection(db, "students"), (snap) => {
    allStudents = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    renderStudentsTable();
  });

  function renderStudentsTable() {
    const tbody = document.getElementById("studentsTableBody");
    tbody.innerHTML = "";
    const filterVal = yearFilter.value;
    const filtered = allStudents.filter((s) => filterVal === "ALL" || s.examYear === filterVal);

    filtered.forEach((st) => {
      const tr = document.createElement("tr");
      const thumb = st.photoData
        ? `<img src="${st.photoData}" class="admin-mini-thumb" alt="" />`
        : `<span class="admin-empty-thumb"></span>`;
      const statusBadge = st.isLocked
        ? `<span class="part-status status-locked">LOCKED</span>`
        : `<span class="part-status status-open">ACTIVE</span>`;

      tr.innerHTML = `
        <td>${thumb}</td>
        <td>${st.name}</td>
        <td><strong>${st.nic}</strong></td>
        <td>${st.district}</td>
        <td>${st.examYear}</td>
        <td>${statusBadge}</td>
        <td>
          <button class="btn-mini click-anim act-1y">${st.pack1YearStart ? "Reset 1Y" : "Start 1Y (30d)"}</button>
          <button class="btn-mini click-anim act-6m">${st.pack6MonthStart ? "Reset 6M" : "Start 6M (30d)"}</button>
        </td>
        <td>
          <button class="btn-mini click-anim act-lock">${st.isLocked ? "Unlock" : "Lock"}</button>
          <button class="btn-mini click-anim act-25">25 Lessons</button>
        </td>
      `;

      tr.querySelector(".act-lock").addEventListener("click", async () => {
        await updateDoc(doc(db, "students", st.nic), {
          isLocked: !st.isLocked,
          lockReason: !st.isLocked ? "Locked by Admin" : ""
        });
        showAdminToast(`${st.nic} status updated.`);
      });

      tr.querySelector(".act-1y").addEventListener("click", async () => {
        const nextVal = st.pack1YearStart ? null : serverTimestamp();
        await updateDoc(doc(db, "students", st.nic), { pack1YearStart: nextVal });
        showAdminToast(`1 Year Pack updated for ${st.nic}`);
      });

      tr.querySelector(".act-6m").addEventListener("click", async () => {
        const nextVal = st.pack6MonthStart ? null : serverTimestamp();
        await updateDoc(doc(db, "students", st.nic), { pack6MonthStart: nextVal });
        showAdminToast(`6 Month Pack updated for ${st.nic}`);
      });

      tr.querySelector(".act-25").addEventListener("click", () => {
        open25LessonsEditor(st);
      });

      tbody.appendChild(tr);
    });
  }

  function open25LessonsEditor(st) {
    active25Student = st;
    const editor = document.getElementById("lesson25Editor");
    const grid = document.getElementById("checkboxes25Grid");
    document.getElementById("selectedStudentLabel").textContent = `${st.name} (${st.nic})`;
    grid.innerHTML = "";
    const currentSet = new Set(Array.isArray(st.unlockedLessons) ? st.unlockedLessons.map(Number) : []);

    for (let i = 1; i <= 25; i++) {
      const label = document.createElement("label");
      label.className = "lesson-check-chip";
      label.innerHTML = `<input type="checkbox" value="${i}" ${currentSet.has(i) ? "checked" : ""} /> <span>L${i}</span>`;
      grid.appendChild(label);
    }
    editor.classList.remove("hidden");
  }

  document.getElementById("save25LessonsBtn").addEventListener("click", async () => {
    if (!active25Student) return;
    const checked = Array.from(document.querySelectorAll("#checkboxes25Grid input:checked")).map((cb) => Number(cb.value));
    await updateDoc(doc(db, "students", active25Student.nic), { unlockedLessons: checked });
    showAdminToast(`25 Lessons saved for ${active25Student.nic}`);
  });

  // 6. Weekly Top 7 Manager (2027 / 2028 / 2029)
  const top7AdminYear = document.getElementById("top7AdminYear");
  const top7FormRows = document.getElementById("top7FormRows");

  function buildTop7Inputs(existingEntries = []) {
    top7FormRows.innerHTML = "";
    for (let i = 0; i < 7; i++) {
      const ex = existingEntries[i] || {};
      const row = document.createElement("div");
      row.className = "top7-row-card";
      row.innerHTML = `
        <strong>Rank #${i + 1}</strong>
        <input type="text" class="t7-nic" placeholder="NIC (auto-fetches photo)" value="${ex.nic || ""}" />
        <input type="text" class="t7-name" placeholder="Student Name" value="${ex.name || ""}" />
        <input type="number" class="t7-marks" placeholder="Marks" value="${ex.marks ?? ""}" />
      `;
      top7FormRows.appendChild(row);
    }
  }

  async function loadAdminTop7(yr) {
    const snap = await getDoc(doc(db, "top7", yr));
    buildTop7Inputs(snap.exists() ? snap.data().entries || [] : []);
  }

  top7AdminYear.addEventListener("change", () => loadAdminTop7(top7AdminYear.value));
  loadAdminTop7(top7AdminYear.value);

  document.getElementById("saveTop7Btn").addEventListener("click", async () => {
    const yr = top7AdminYear.value;
    const cards = Array.from(document.querySelectorAll(".top7-row-card"));
    const entries = [];
    for (const card of cards) {
      const nicVal = card.querySelector(".t7-nic").value.trim().toUpperCase();
      const nameVal = card.querySelector(".t7-name").value.trim();
      const marksVal = card.querySelector(".t7-marks").value.trim();
      if (nameVal || nicVal || marksVal !== "") {
        entries.push({
          nic: nicVal,
          name: nameVal,
          marks: Number(marksVal || 0)
        });
      }
    }
    await setDoc(doc(db, "top7", yr), { entries, updatedAt: serverTimestamp() });
    showAdminToast(`Weekly Top 7 published for ${yr}!`);
  });
}