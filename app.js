/**
 * 黛咪美學時尚館（高雄左營・Demi Beauty Salon）營業推廣旗艦版互動邏輯
 * 特色：零外部跳轉、全站站內高畫質圖片＋MP4 影片播放器、手足與霧眉動態賞析輪播、音樂預設關閉且播片自動暫停
 */

(() => {
  const data = window.DEMI_DATA;
  const music = window.salonMusic;

  let activeNailFilter = "all";
  let activeSkinFilter = "all";
  let activeBrowFilter = "all";
  let modalPlaylist = [];
  let modalIndex = 0;
  let resumeMusicAfterVideo = false;
  const selectedConsult = new Set();

  const $ = (sel) => document.querySelector(sel);

  let toastTimer = null;
  function showToast(msg) {
    const el = $("#toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => el.classList.remove("show"), 2600);
  }

  /* ---------- 背景音樂同步（預設嚴格關閉） ---------- */
  function syncMusicUI(isPlaying, volume) {
    const hBtn = $("#headerMusicToggle");
    const fBtn = $("#floatMusicToggle");
    const fText = $("#floatMusicBtnText");
    const fStatus = $("#floatMusicStatus");
    const vol = $("#musicVolume");
    const heroBtn = $("#heroMusicBtn");

    if (hBtn) {
      hBtn.classList.toggle("is-playing", isPlaying);
      hBtn.setAttribute("aria-pressed", String(isPlaying));
      const label = hBtn.querySelector(".music-label");
      if (label) label.textContent = isPlaying ? "音樂 開" : "音樂 關";
    }
    if (fBtn) {
      fBtn.classList.toggle("is-playing", isPlaying);
      fBtn.setAttribute("aria-pressed", String(isPlaying));
    }
    if (fText) fText.textContent = isPlaying ? "關閉音樂" : "開啟音樂";
    if (fStatus) fStatus.textContent = isPlaying ? "柔和播放中" : "音樂預設關閉";
    if (vol) {
      vol.classList.toggle("hidden", !isPlaying);
      vol.value = String(volume);
    }
    if (heroBtn) {
      heroBtn.textContent = isPlaying ? "關閉背景音樂" : "點此開啟音樂";
    }
  }

  async function toggleMusic() {
    try {
      const wasPlaying = music.isPlaying;
      resumeMusicAfterVideo = false;
      await music.toggle();
      showToast(wasPlaying ? "已關閉背景音樂" : "已開啟輕柔背景音樂");
    } catch {
      showToast("此瀏覽器無法啟用音訊播放");
    }
  }

  function initMusic() {
    music.subscribe(syncMusicUI);
    syncMusicUI(false, music.volume);
    $("#headerMusicToggle")?.addEventListener("click", toggleMusic);
    $("#floatMusicToggle")?.addEventListener("click", toggleMusic);
    $("#heroMusicBtn")?.addEventListener("click", toggleMusic);
    $("#musicVolume")?.addEventListener("input", (e) => music.setVolume(e.target.value));
  }

  /* ---------- Hero Dock & Journey ---------- */
  function renderHeroAndJourney() {
    const dock = $("#heroDock");
    if (dock) {
      dock.innerHTML = data.heroDock
        .map(
          (d) => `
          <a href="${d.href}" class="dock-card">
            <div class="dock-thumb"><img src="${d.image}" alt="${d.title}" /></div>
            <div class="dock-meta">
              <strong>${d.title}</strong>
              <span>${d.meta}</span>
            </div>
          </a>`
        )
        .join("");
    }

    const journey = $("#journeyStrip");
    if (journey) {
      journey.innerHTML = data.journeySteps
        .map(
          (s) => `
          <article class="journey-step">
            <div class="journey-num">${s.num}</div>
            <h3>${s.title}</h3>
            <p>${s.desc}</p>
          </article>`
        )
        .join("");
    }
  }

  /* ---------- Reusable Compact Service Pills & Media Grid ---------- */
  function renderServiceBar(selector, items) {
    const el = $(selector);
    if (!el) return;
    el.innerHTML = items
      .map((s) => `<span class="svc-pill" title="${s.desc}">${s.title}</span>`)
      .join("");
  }

  function buildMediaCardHtml(item, isSquare = false) {
    const isVideo = item.type === "video";
    const thumbSrc = isVideo ? item.poster : item.src;
    return `
      <button type="button" class="media-card" data-media-id="${item.id}" aria-label="${isVideo ? "站內播放影片：" : "放大瀏覽照片："}${item.title}">
        <div class="media-frame ${isSquare ? "square" : ""}">
          <img src="${thumbSrc}" alt="${item.title}" loading="lazy" />
          <span class="media-badge ${isVideo ? "video" : ""}">${item.tag}</span>
          ${isVideo ? `<span class="play-disc" aria-hidden="true">▶</span>` : ""}
        </div>
        <div class="media-body">
          <span class="media-sub">${item.date}</span>
          <h3 class="media-title">${item.title}</h3>
          <span class="media-hint">${isVideo ? "點擊站內播放影片" : "點擊放大欣賞細節"}</span>
        </div>
      </button>`;
  }

  function renderNails() {
    renderServiceBar("#nailsServices", data.nails.services);
    const grid = $("#nailsGrid");
    if (!grid) return;
    const list =
      activeNailFilter === "all"
        ? data.nails.media
        : data.nails.media.filter((m) => m.filter === activeNailFilter);

    grid.innerHTML = list.map((m) => buildMediaCardHtml(m, false)).join("");
    grid.querySelectorAll(".media-card").forEach((card) => {
      card.addEventListener("click", () => {
        const idx = list.findIndex((x) => x.id === card.dataset.mediaId);
        openModal(list, idx, "凝膠美甲・穿戴甲");
      });
    });
  }

  function renderSkincare() {
    renderServiceBar("#skinServices", data.skincare.services);
    const grid = $("#skinGrid");
    if (!grid) return;
    const list =
      activeSkinFilter === "all"
        ? data.skincare.media
        : data.skincare.media.filter((m) => m.filter === activeSkinFilter);

    grid.innerHTML = list.map((m) => buildMediaCardHtml(m, false)).join("");
    grid.querySelectorAll(".media-card").forEach((card) => {
      card.addEventListener("click", () => {
        const idx = list.findIndex((x) => x.id === card.dataset.mediaId);
        openModal(list, idx, "護膚管理・問題肌");
      });
    });
  }

  function initFilterPills(containerSelector, onChange) {
    const wrap = $(containerSelector);
    if (!wrap) return;
    wrap.querySelectorAll(".filter-pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        wrap.querySelectorAll(".filter-pill").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        onChange(btn.dataset.filter);
      });
    });
  }

  /* ---------- In-Page Cinema Lookbook Reel (for Foot Care & Brows) ---------- */
  function createCinemaReel(mountSelector, items, labelZh, consultPrefix) {
    const mount = $(mountSelector);
    if (!mount || !items.length) return;

    let idx = 0;
    let playing = true;
    let progress = 0;
    const intervalMs = 4500;
    const tickMs = 100;

    mount.innerHTML = `
      <div class="cinema-reel-box">
        <div class="cinema-stage is-playing">
          <img src="${items[0].src}" alt="${items[0].title}" />
          <div class="cinema-progress-track"><div class="cinema-progress-fill"></div></div>
        </div>
        <div class="cinema-info">
          <div class="cinema-kicker">${labelZh} · 站內動態賞析（${items.length} 則實拍）</div>
          <h3></h3>
          <p></p>
          <div class="cinema-controls">
            <button type="button" class="btn btn-soft btn-sm reel-prev">← 上一張</button>
            <button type="button" class="btn btn-mauve btn-sm reel-toggle">暫停輪播</button>
            <button type="button" class="btn btn-soft btn-sm reel-next">下一張 →</button>
            <button type="button" class="btn btn-soft btn-sm reel-zoom">放大檢視</button>
          </div>
          <div class="cinema-dots">
            ${items
              .map((_, i) => `<button type="button" class="cinema-dot ${i === 0 ? "active" : ""}" data-i="${i}" aria-label="第 ${i + 1} 張"></button>`)
              .join("")}
          </div>
        </div>
      </div>
    `;

    const stage = mount.querySelector(".cinema-stage");
    const img = mount.querySelector(".cinema-stage img");
    const fill = mount.querySelector(".cinema-progress-fill");
    const titleEl = mount.querySelector("h3");
    const descEl = mount.querySelector("p");
    const toggleBtn = mount.querySelector(".reel-toggle");
    const dots = mount.querySelectorAll(".cinema-dot");

    function paint() {
      const item = items[idx];
      img.style.opacity = "0.2";
      window.setTimeout(() => {
        img.src = item.src;
        img.alt = item.title;
        img.style.opacity = "1";
      }, 140);
      titleEl.textContent = item.title;
      descEl.textContent = item.caption;
      dots.forEach((d, i) => d.classList.toggle("active", i === idx));
      progress = 0;
      fill.style.width = "0%";
      stage.classList.toggle("is-playing", playing);
    }

    paint();

    window.setInterval(() => {
      if (!playing) return;
      progress += (tickMs / intervalMs) * 100;
      if (progress >= 100) {
        idx = (idx + 1) % items.length;
        paint();
      } else {
        fill.style.width = `${progress}%`;
      }
    }, tickMs);

    mount.querySelector(".reel-prev").addEventListener("click", () => {
      idx = (idx - 1 + items.length) % items.length;
      paint();
    });
    mount.querySelector(".reel-next").addEventListener("click", () => {
      idx = (idx + 1) % items.length;
      paint();
    });
    toggleBtn.addEventListener("click", () => {
      playing = !playing;
      toggleBtn.textContent = playing ? "暫停輪播" : "播放輪播";
      stage.classList.toggle("is-playing", playing);
    });
    mount.querySelector(".reel-zoom").addEventListener("click", () => {
      openModal(items, idx, consultPrefix);
    });
    dots.forEach((dot) => {
      dot.addEventListener("click", () => {
        idx = Number(dot.dataset.i);
        paint();
      });
    });
  }

  function renderBrowGrid() {
    const browGrid = $("#browGrid");
    if (!browGrid) return;
    const list =
      activeBrowFilter === "all"
        ? data.brows.media
        : data.brows.media.filter((m) => m.filter === activeBrowFilter);

    browGrid.innerHTML = list.map((m) => buildMediaCardHtml(m, true)).join("");
    browGrid.querySelectorAll(".media-card").forEach((card) => {
      card.addEventListener("click", () => {
        const idx = list.findIndex((x) => x.id === card.dataset.mediaId);
        openModal(list, idx, "輕星粉霧眉・美睫");
      });
    });
  }

  function renderFootAndBrows() {
    renderServiceBar("#footServices", data.footcare.services);
    createCinemaReel("#footCinema", data.footcare.media, "手足保養", "手足保養・孕媽咪嫩足");
    const footGrid = $("#footGrid");
    if (footGrid) {
      footGrid.innerHTML = data.footcare.media.map((m) => buildMediaCardHtml(m, true)).join("");
      footGrid.querySelectorAll(".media-card").forEach((card) => {
        card.addEventListener("click", () => {
          const idx = data.footcare.media.findIndex((x) => x.id === card.dataset.mediaId);
          openModal(data.footcare.media, idx, "手足保養・孕媽咪嫩足");
        });
      });
    }

    renderServiceBar("#browServices", data.brows.services);
    createCinemaReel("#browCinema", data.brows.media, "輕星粉霧眉・角蛋白美睫", "輕星粉霧眉・美睫");
    renderBrowGrid();
  }

  /* ---------- Seasonal Offers (In-page Video, Zero Jump) ---------- */
  function renderOffers() {
    const grid = $("#offersGrid");
    if (!grid) return;
    grid.innerHTML = data.seasonalOffers
      .map(
        (o, idx) => `
        <article class="offer-card">
          <div class="offer-media" data-offer-video="${idx}" role="button" tabindex="0" aria-label="站內播放影片：${o.title}">
            <img src="${o.image}" alt="${o.title}" loading="lazy" />
            <span class="media-badge video">實拍影片</span>
            <span class="play-disc" aria-hidden="true">▶</span>
          </div>
          <div class="offer-body">
            <div class="offer-tag">${o.tag}</div>
            <h3 class="offer-title">${o.title}</h3>
            <div>
              <span class="offer-price">${o.priceText}</span>
              ${o.originalPrice ? `<span class="offer-orig">${o.originalPrice}</span>` : ""}
            </div>
            <div class="offer-meta">${o.meta}</div>
            <p class="offer-desc">${o.desc}</p>
            <div class="offer-actions">
              <button type="button" class="btn btn-mauve btn-sm" data-offer-consult="${o.consultValue}">加入預約單</button>
              <button type="button" class="btn btn-soft btn-sm" data-offer-video="${idx}">站內看影片</button>
            </div>
          </div>
        </article>`
      )
      .join("");

    const offerMediaList = data.seasonalOffers.map((o, i) => ({
      id: `offer-${i}`,
      type: "video",
      tag: o.tag,
      date: "季節禮遇",
      title: o.title,
      src: o.videoSrc,
      poster: o.image,
      caption: `${o.priceText}｜${o.meta}\n${o.desc}`
    }));

    grid.querySelectorAll("[data-offer-video]").forEach((el) => {
      el.addEventListener("click", () => {
        openModal(offerMediaList, Number(el.dataset.offerVideo), "季節保養與禮盒禮遇");
      });
    });
    grid.querySelectorAll("[data-offer-consult]").forEach((btn) => {
      btn.addEventListener("click", () => addConsultOption(btn.dataset.offerConsult, true));
    });
  }

  /* ---------- In-Page Cinema Modal (Photo + Local MP4 Video) ---------- */
  let currentCatLabel = "";
  function openModal(list, index, categoryLabel) {
    modalPlaylist = list;
    modalIndex = Math.max(0, Math.min(index, list.length - 1));
    currentCatLabel = categoryLabel;
    renderModalItem();
    $("#cinemaModal").classList.add("open");
    document.body.style.overflow = "hidden";
  }

  function renderModalItem() {
    const item = modalPlaylist[modalIndex];
    if (!item) return;
    const host = $("#modalMediaHost");
    host.innerHTML = "";

    // Stop any previous video
    if (item.type === "video") {
      // Auto-pause background music so audio never clashes
      if (music.isPlaying) {
        resumeMusicAfterVideo = true;
        music.stop();
      }
      const video = document.createElement("video");
      video.src = item.src;
      if (item.poster) video.poster = item.poster;
      video.controls = true;
      video.autoplay = true;
      video.playsInline = true;
      video.preload = "auto";
      host.appendChild(video);
    } else {
      const img = document.createElement("img");
      img.src = item.src;
      img.alt = item.title;
      host.appendChild(img);
    }

    $("#modalCat").textContent = `${currentCatLabel} · ${item.tag || ""}`;
    $("#modalTitle").textContent = item.title;
    $("#modalCounter").textContent = `第 ${modalIndex + 1} / ${modalPlaylist.length} 則作品${item.date ? ` ｜ ${item.date}` : ""}`;
    $("#modalCaption").textContent = item.caption || "";

    const showNav = modalPlaylist.length > 1;
    $("#modalPrev").style.display = showNav ? "grid" : "none";
    $("#modalNext").style.display = showNav ? "grid" : "none";
  }

  function closeModal() {
    const host = $("#modalMediaHost");
    const vid = host?.querySelector("video");
    if (vid) {
      vid.pause();
      vid.removeAttribute("src");
      vid.load();
    }
    host.innerHTML = "";
    $("#cinemaModal").classList.remove("open");
    document.body.style.overflow = "";

    if (resumeMusicAfterVideo) {
      resumeMusicAfterVideo = false;
      music.start().catch(() => {});
    }
  }

  function initModal() {
    $("#modalClose")?.addEventListener("click", closeModal);
    $("#modalCloseAlt")?.addEventListener("click", closeModal);
    $("#cinemaModal")?.addEventListener("click", (e) => {
      if (e.target === $("#cinemaModal")) closeModal();
    });
    $("#modalPrev")?.addEventListener("click", () => {
      modalIndex = (modalIndex - 1 + modalPlaylist.length) % modalPlaylist.length;
      renderModalItem();
    });
    $("#modalNext")?.addEventListener("click", () => {
      modalIndex = (modalIndex + 1) % modalPlaylist.length;
      renderModalItem();
    });
    $("#modalAddConsult")?.addEventListener("click", () => {
      const item = modalPlaylist[modalIndex];
      if (item) {
        closeModal();
        addConsultOption(`想詢問作品：${item.title}`, true);
      }
    });
    document.addEventListener("keydown", (e) => {
      if (!$("#cinemaModal").classList.contains("open")) return;
      if (e.key === "Escape") closeModal();
      if (e.key === "ArrowLeft" && modalPlaylist.length > 1) {
        modalIndex = (modalIndex - 1 + modalPlaylist.length) % modalPlaylist.length;
        renderModalItem();
      }
      if (e.key === "ArrowRight" && modalPlaylist.length > 1) {
        modalIndex = (modalIndex + 1) % modalPlaylist.length;
        renderModalItem();
      }
    });
  }

  /* ---------- FAQ Accordion ---------- */
  function renderFaqs() {
    const wrap = $("#faqList");
    if (!wrap) return;
    wrap.innerHTML = data.faqs
      .map(
        (f, i) => `
        <div class="faq-item ${i === 0 ? "open" : ""}">
          <button type="button" class="faq-q" aria-expanded="${i === 0}">
            <span>${f.q}</span>
            <span class="faq-plus" aria-hidden="true">+</span>
          </button>
          <div class="faq-a" style="${i === 0 ? "max-height:240px;" : ""}">
            <div class="faq-a-inner">${f.a}</div>
          </div>
        </div>`
      )
      .join("");

    wrap.querySelectorAll(".faq-q").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = btn.closest(".faq-item");
        const panel = item.querySelector(".faq-a");
        const isOpen = item.classList.toggle("open");
        btn.setAttribute("aria-expanded", String(isOpen));
        panel.style.maxHeight = isOpen ? `${panel.scrollHeight}px` : "0";
      });
    });
  }

  /* ---------- Consultation Builder ---------- */
  function renderConsultSheet() {
    const sheet = $("#consultSheet");
    if (!sheet) return;
    sheet.innerHTML = data.consultGroups
      .map(
        (g) => `
        <div class="consult-group">
          <h3>${g.title}</h3>
          <div class="consult-checks">
            ${g.options
              .map(
                (opt) => `
                <label class="c-item ${selectedConsult.has(opt) ? "selected" : ""}">
                  <input type="checkbox" value="${opt}" ${selectedConsult.has(opt) ? "checked" : ""} />
                  <span>${opt}</span>
                </label>`
              )
              .join("")}
          </div>
        </div>`
      )
      .join("");

    sheet.querySelectorAll('input[type="checkbox"]').forEach((input) => {
      input.addEventListener("change", () => {
        if (input.checked) selectedConsult.add(input.value);
        else selectedConsult.delete(input.value);
        input.closest(".c-item")?.classList.toggle("selected", input.checked);
        renderConsultPreview();
      });
    });
  }

  function renderConsultPreview() {
    const el = $("#selectedPreview");
    if (!el) return;
    const list = Array.from(selectedConsult);
    el.innerHTML = list.length
      ? list.map((x) => `<div>・${x}</div>`).join("")
      : "尚未勾選項目，也可以直接填寫想詢問的問題。";
  }

  function addConsultOption(val, scroll = false) {
    selectedConsult.add(val);
    renderConsultSheet();
    renderConsultPreview();
    showToast("已加入預約備忘單");
    if (scroll) $("#consult")?.scrollIntoView({ behavior: "smooth" });
  }

  async function copyConsultMessage() {
    const name = $("#guestName")?.value.trim() || "（未填寫）";
    const time = $("#guestTime")?.value.trim() || "（方便再麻煩推薦時段）";
    const note = $("#guestNote")?.value.trim() || "無";
    const list = Array.from(selectedConsult);

    const lines = [
      "小瑜妳好～我想預約／諮詢高雄「黛咪美學時尚館」：",
      `稱呼：${name}`,
      `希望時段：${time}`,
      "",
      "想預約或詢問的項目："
    ];
    if (list.length === 0) lines.push("・想先依目前狀況討論適合的課程或款式");
    else list.forEach((x) => lines.push(`・${x}`));
    lines.push("", `備註：${note}`, "", "麻煩有空時回覆我，謝謝妳！");

    const text = lines.join("\n");
    try {
      await navigator.clipboard.writeText(text);
      showToast("預約訊息已複製，歡迎貼至 WhatsApp / Messenger");
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      showToast("預約訊息已複製，歡迎貼至 WhatsApp / Messenger");
    }
  }

  /* ---------- Visit Rows & Menu ---------- */
  function renderVisitRows() {
    const wrap = $("#visitRows");
    if (!wrap) return;
    const b = data.brand;
    wrap.innerHTML = `
      <div class="visit-row">
        <span class="visit-label">地址</span>
        <div>${b.postal} ${b.address}<small>${b.landmark}</small></div>
      </div>
      <div class="visit-row">
        <span class="visit-label">預約專線</span>
        <div>
          <a href="${b.phonePrimaryHref}">${b.phonePrimary}</a>（${b.phonePrimaryNote}）
          <small><a href="${b.phoneSecondaryHref}">${b.phoneSecondary}</a>（${b.phoneSecondaryNote}）</small>
        </div>
      </div>
      <div class="visit-row">
        <span class="visit-label">服務方式</span>
        <div>全面採一對一專屬預約制<small>溫馨舒適、不強迫推銷，孕媽咪與敏感肌皆可安心</small></div>
      </div>
      <div class="visit-row">
        <span class="visit-label">電子信箱</span>
        <div><a href="mailto:${b.email}">${b.email}</a></div>
      </div>
    `;
  }

  function initChrome() {
    const header = $("#siteHeader");
    window.addEventListener("scroll", () => {
      header?.classList.toggle("scrolled", window.scrollY > 20);
    }, { passive: true });

    const toggle = $("#menuToggle");
    const nav = $("#navLinks");
    toggle?.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
      toggle.textContent = open ? "×" : "☰";
    });
    nav?.querySelectorAll("a").forEach((a) => {
      a.addEventListener("click", () => {
        nav.classList.remove("open");
        if (toggle) {
          toggle.setAttribute("aria-expanded", "false");
          toggle.textContent = "☰";
        }
      });
    });

    document.querySelectorAll("[data-quick-consult]").forEach((btn) => {
      btn.addEventListener("click", () => addConsultOption(btn.dataset.quickConsult, true));
    });

    $("#copyConsultBtn")?.addEventListener("click", copyConsultMessage);
  }

  /* ---------- Init ---------- */
  renderHeroAndJourney();
  renderNails();
  initFilterPills("#nailsFilters", (f) => {
    activeNailFilter = f;
    renderNails();
  });
  renderFootAndBrows();
  initFilterPills("#browFilters", (f) => {
    activeBrowFilter = f;
    renderBrowGrid();
  });
  renderSkincare();
  initFilterPills("#skinFilters", (f) => {
    activeSkinFilter = f;
    renderSkincare();
  });
  renderOffers();
  renderFaqs();
  renderConsultSheet();
  renderConsultPreview();
  renderVisitRows();
  initModal();
  initMusic();
  initChrome();
})();
