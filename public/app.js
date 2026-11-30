const $ = (s) => document.querySelector(s);
let state,
  screen = "home",
  timer;
const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const date = (v) =>
  v
    ? new Date(v).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })
    : "Chưa xác minh";
const kind = {
  jobs: "Tuyển dụng",
  threat: "Mối đe dọa",
  technology: "Tin công nghệ",
  guidance: "Hướng dẫn",
  report: "Báo cáo",
  framework: "Khung kỹ năng",
};
const link = (u, t) =>
  `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t)} ↗</a>`;
const tag = (t) => `<span class="tag">${esc(t)}</span>`;
const empty = (t) => `<div class="empty">${esc(t)}</div>`;
function evidence(list) {
  return list.length
    ? `<ul class="evidence">${list.map((i) => `<li>${tag(kind[i.kind])} ${i.kind === "jobs" && i.activeSample === false ? tag("Lịch sử · ngoài mẫu hiện hành") : ""} ${link(i.url, i.title)}<small>${esc(i.source)} · ${date(i.published)}</small></li>`).join("")}</ul>`
    : empty("Thiếu dữ liệu. Hãy cập nhật nguồn và kiểm tra lại.");
}
function skill(t) {
  return `<article class="card skill"><div class="card-top">${tag(t.priority)}<span>${t.counts.sources} nguồn</span></div><h3>${esc(t.name)}</h3><p>${esc(t.reason)}</p><div class="pills">${tag((t.counts.jobsVN || 0) + " tin VN")} ${tag((t.counts.jobsInternational || 0) + " tin quốc tế")}${tag(t.counts.threat + " tín hiệu đe dọa")}</div><details><summary>Lý do, kỹ năng & bằng chứng</summary><p>${esc(t.relevance)}</p><p><b>Nền tảng:</b> ${esc(t.skills)}</p><p><b>Bắt đầu:</b> ${esc(t.action)}</p>${t.singleSource ? '<p class="notice">Chỉ một nguồn hỗ trợ; cần đối chiếu độc lập.</p>' : ""}${evidence(t.evidence)}<h3>Tài nguyên học liên quan</h3>${resourceLinks(state.resources.filter((r) => r.status === "verified" && r.planEligible && r.tracks.includes(t.id)))}</details></article>`;
}
function heading(k, title, desc) {
  return `<div class="heading"><div class="eyebrow">${k}</div><h1>${title}</h1><p>${desc}</p></div>`;
}
function home() {
  const last = state.runs.find((r) => r.finished),
    newItems = last
      ? state.items.filter((i) => i.collected >= last.started)
      : [];
  const t = state.analysis.find((t) => t.evidence.length);
  const ok = state.sources.filter((s) => s.status === "ok").length;
  return (
    heading(
      "HÔM NAY, HỌC GÌ ĐỂ TIẾN LÊN?",
      "Bắt nhịp thay đổi.<br><em>Chọn việc đáng học.</em>",
      "Một góc nhìn có căn cứ dành cho hành trình An ninh mạng của Hà.",
    ) +
    `<section class="hero"><div><span class="eyebrow">BƯỚC TIẾP THEO CỦA HÀ</span><h2>${esc(t ? t.name : "Bắt đầu từ bằng chứng")}</h2><p>${esc(t ? t.action : "Cập nhật nguồn để nhận gợi ý có căn cứ.")}</p><a class="button" href="#plan">Xem kế hoạch 4 tuần <span>→</span></a></div><div class="orbit" aria-hidden="true"><div>LEARN<br><b>↗</b><br>BUILD</div></div></section><div class="stats"><div><strong>${newItems.length}</strong><span>Tin mới trong đợt gần nhất</span></div><div><strong>${ok}<small> / ${state.sources.length}</small></strong><span>Nguồn đang hoạt động</span></div><div><strong>${state.profile.hours}<small> giờ</small></strong><span>Thời gian học mỗi tuần</span></div></div><section><div class="section-head"><h2>Kỹ năng đáng khảo sát</h2><a href="#skills">Xem tất cả →</a></div><p class="muted">Ưu tiên dựa trên bằng chứng trong mẫu, không phải thứ hạng toàn thị trường.</p><div class="grid">${state.analysis.slice(0, 3).map(skill).join("")}</div></section><section class="card"><div class="section-head"><h2>Bản tin thay đổi</h2>${tag(last ? last.status : "Chưa cập nhật")}</div><p class="muted">Đợt gần nhất: ${date(last?.finished)} · ${last?.added || 0} bản ghi mới. Nguồn trong thời gian chờ được giữ cache.</p>${newItems.length ? evidence(newItems.slice(0, 5)) : empty("Không có bản ghi mới trong đợt gần nhất. Dữ liệu đã có vẫn được giữ nguyên.")}<details><summary>Giới hạn dữ liệu cần biết</summary><p>Mẫu tuyển dụng quốc tế và mẫu Bosch Việt Nam được tách phạm vi, chỉ phân tích chức danh bảo mật; chưa đại diện thị trường. Báo cáo TopDev 2024–2025 chỉ là bối cảnh cũ. Tin công nghệ và CVE không đo nhu cầu tuyển dụng hoặc thị phần. Chưa đủ dữ liệu để tính tăng/giảm.</p></details></section>`
  );
}
function skills() {
  return (
    heading(
      "ĐỌC TÍN HIỆU, GIỮ ĐÚNG NGỮ CẢNH",
      "Kỹ năng & bằng chứng",
      "Mở từng thẻ để xem nguồn và bước thực hành.",
    ) +
    `<details class="card"><summary>Cách xác định ưu tiên</summary><p>“Nên khảo sát trước”: có tin tuyển dụng khớp từ khóa từ ít nhất hai doanh nghiệp độc lập trong 90 ngày. “Có tín hiệu”: có bằng chứng phù hợp nhưng chưa đáp ứng điều kiện đó. “Thiếu dữ liệu”: chưa có bản ghi khớp. Sắp xếp theo số tin tuyển dụng trong mẫu, số nguồn, rồi số bằng chứng. Đây là quy tắc từ khóa, có thể khớp sai; cần đọc bản gốc. Tin tuyển dụng chỉ tính nếu được nhìn thấy lại trong 7 ngày.</p></details><div class="grid">${state.analysis.map(skill).join("")}</div>`
  );
}
function forecasts() {
  const current = state.forecasts[0];
  return (
    forecastPanel() +
    heading(
      "CHUẨN BỊ, KHÔNG ĐOÁN CHẮC",
      "Góc nhìn tương lai",
      "Kịch bản 3, 6 và 12 tháng; độ tin cậy thấp khi chưa có lịch sử dài.",
    ) +
    (current
      ? `<p class="muted">Lập lúc ${date(current.created)} · Phiên bản #${current.id}</p><div class="grid">${current.payload.map((f) => `<article class="card"><div class="eyebrow">${f.months} THÁNG TỚI</div><h2>Chuẩn bị có điều kiện</h2>${tag(f.confidence)}<p>${esc(f.scenario)}</p><details><summary>Căn cứ & điều kiện điều chỉnh</summary><p><b>Giả định:</b> ${esc(f.assumptions)}</p><p><b>Theo dõi:</b> ${esc(f.watch)}</p><p><b>Điều chỉnh khi:</b> ${esc(f.revise)}</p>${f.basis.map((b) => `<h3>${esc(b.track)}</h3>${evidence(b.evidence)}`).join("") || empty("Thiếu bằng chứng; chưa thể lập căn cứ. Cần thu thập thêm dữ liệu.")}</details><p class="next"><b>Chuẩn bị:</b> ${esc(f.action)}</p></article>`).join("")}</div><details class="card"><summary>Lịch sử phiên bản (${state.forecasts.length} bản gần nhất)</summary>${state.forecasts
          .slice(1)
          .map(
            (s) =>
              `<details><summary>#${s.id} · ${date(s.created)}</summary>${s.payload.map((f) => `<p><b>${f.months} tháng:</b> ${esc(f.scenario)}</p><p>${esc(f.assumptions)}</p>`).join("")}</details>`,
          )
          .join("")}</details>`
      : empty("Chưa có phiên bản. Cập nhật dữ liệu để lưu kịch bản đầu tiên."))
  );
}
function plan() {
  const p = state.profile;
  return (
    heading(
      "BIẾN QUAN SÁT THÀNH TIẾN BỘ",
      "Kế hoạch của Hà",
      "Điều chỉnh thời gian, chọn hướng và giữ lại bằng chứng mình đã làm được.",
    ) +
    `<details class="card profile"><summary>Hồ sơ học tập · ${esc(p.level)} · ${p.hours} giờ/tuần</summary><form id="profile"><div class="form-grid"><label>Trình độ<select name="level">${["Mới bắt đầu", "Đã có nền tảng", "Đã làm dự án"].map((x) => `<option ${p.level === x ? "selected" : ""}>${x}</option>`).join("")}</select></label><label>Hướng quan tâm<select name="direction">${[{ id: "chưa chọn", name: "Chưa chọn" }, ...state.analysis].map((x) => `<option value="${x.id}" ${p.direction === x.id ? "selected" : ""}>${x.name}</option>`).join("")}</select></label><label>Giờ học / tuần<input name="hours" type="number" min="1" max="80" value="${p.hours}" required></label><label>Ngân sách / tháng (₫)<input name="budget" type="number" min="0" max="100000000" value="${p.budget}" required></label><label>Kỹ năng đã biết<input name="known" maxlength="1000" value="${esc(p.known)}" placeholder="Ví dụ: C++, mạng cơ bản"></label><label>Mục tiêu<input name="goal" maxlength="1000" value="${esc(p.goal)}"></label></div><button type="submit">Lưu & điều chỉnh kế hoạch</button></form></details><div class="section-head"><h2>${esc(state.plan.track)}</h2>${tag(Object.values(state.completed).filter(Boolean).length + " mục hoàn thành (mọi hướng)")}</div><p class="muted">${esc(state.plan.assumption)}</p><div class="weeks">${state.plan.weeks.map((w) => `<article class="card week ${state.completed[w.id] ? "complete" : ""}"><div class="week-number">0${w.week}</div><div><div class="card-top">${tag(w.hours + " giờ / tuần")}<label class="check"><input type="checkbox" data-week="${w.id}" ${state.completed[w.id] ? "checked" : ""}> Đã hoàn thành</label></div><h2>${esc(w.title)}</h2><p>${esc(w.task)}</p><p class="muted">${esc(w.focus)} ${esc(w.scope)}</p><details><summary>Sản phẩm, tự kiểm tra & tài nguyên</summary><p><b>Nền tảng:</b> ${esc(w.foundation)}</p><p><b>Mục tiêu cá nhân:</b> ${esc(w.goal)}</p><p><b>Sản phẩm:</b> ${esc(w.deliverable)}</p><ul>${w.criteria.map((c) => `<li>${esc(c)}</li>`).join("")}</ul><p>${link(w.resource, w.resourceName)}</p><p>${esc(w.cost)} ${esc(w.budget)}</p><h3>Thư viện đã khảo sát</h3>${resourceLinks(w.learningResources)}<h3>Bằng chứng liên quan</h3>${evidence(state.plan.evidence.slice(0, 4))}</details><button class="secondary" data-capture="${w.id}">Lưu sản phẩm & bằng chứng</button></div></article>`).join("")}</div>`
  );
}
function legacySourcesView() {
  const last = state.runs.find((r) => r.finished);
  let ai;
  try {
    ai = JSON.parse(last?.ai || "null");
  } catch {}
  return (
    heading(
      "MINH BẠCH TỪ ĐIỂM BẮT ĐẦU",
      "Nguồn dữ liệu",
      "Kiểm tra trạng thái, phạm vi và ngày gốc trước khi dựa vào một nhận định.",
    ) +
    `<div class="notice">Cập nhật tối đa theo khoảng chờ của từng nguồn (6–168 giờ). Lịch 07:00 giờ Việt Nam phụ thuộc máy và tiến trình chạy; mở app sẽ kiểm tra cập nhật bù.</div><div class="source-list">${state.sources.map((s) => `<article class="card"><div class="card-top"><h2>${esc(s.name)}</h2>${tag(s.status === "ok" ? "Hoạt động" : s.status === "error" ? "Nguồn lỗi" : s.status === "running" ? "Đang lấy" : "Chưa thu thập")}</div><p>${tag(s.region)} ${tag(kind[s.kind])}</p><p class="muted">Thử gần nhất: ${date(s.lastAttempt)}<br>Thành công: ${date(s.lastSuccess)} · ${s.count || 0} bản ghi trong lần lấy gần nhất</p>${s.error ? `<p class="error">${esc(s.error)}</p>` : ""}<details><summary>Liên kết, điều kiện dùng & dữ liệu</summary><p>${link(s.url, "Mở nguồn")} · ${link(s.terms, "Điều kiện sử dụng")}</p><p>${esc(s.policy)}</p>${evidence(state.items.filter((i) => i.source === s.id).slice(0, 12))}</details></article>`).join("")}</div><section class="card"><h2>Tổng hợp AI</h2><p>${esc(ai?.message || (state.aiConfigured ? "Đã cấu hình; chờ đợt cập nhật." : "Chưa cấu hình AI. Phân tích theo quy tắc vẫn hoạt động."))}</p>${ai?.summary ? `<p>${esc(ai.summary)}</p>${ai.citations.map((u) => link(u, u)).join("<br>")}` : ""}<small>Biến môi trường: AI_BASE_URL, AI_API_KEY, AI_MODEL. Tối đa 1 lượt/đợt, 20 giây, không thử lại. Không hiển thị khóa trên giao diện.</small></section><details class="card"><summary>Lịch sử cập nhật (${state.runs.length} đợt gần nhất)</summary>${state.runs.map((r) => `<p>#${r.id} · ${date(r.started)} → ${date(r.finished)} · ${esc(r.status)} · ${r.added} tin mới</p>`).join("")}</details><section class="card"><h2>Tra cứu bản ghi</h2><input id="search" type="search" placeholder="Tìm tiêu đề hoặc nội dung…" aria-label="Tìm bản ghi"><div id="records">${records(state.items.slice(0, 20))}</div></section>`
  );
}
function records(list) {
  return list
    .map(
      (i) =>
        `<details class="record"><summary>${esc(i.title)}</summary>${i.kind === "jobs" && i.activeSample === false ? '<p class="notice">Bản ghi lịch sử; không được đếm trong mẫu tuyển dụng hiện hành.</p>' : ""}<p>${esc(i.excerpt)}</p><p>${link(i.url, "Đọc tại " + i.source)}</p><small>${esc(kind[i.kind])} · ${esc(i.region)}<br>Ngày gốc: ${date(i.published)} · Thu thập đầu: ${date(i.collected)}<br>Thấy gần nhất: ${date(i.lastSeen)}<br>${esc(i.extra?.location || "")}<br>${esc(i.extra?.dateMeaning || i.extra?.note || "")}</small></details>`,
    )
    .join("");
}
function render() {
  if (!state) return;
  screen = location.hash.slice(1) || "home";
  document
    .querySelectorAll("nav a")
    .forEach((a) => a.classList.toggle("active", a.hash === "#" + screen));
  if (!(screen === "projects" && projectDirty))
    $("#main").innerHTML = (
      {
        home,
        skills,
        forecasts,
        plan,
        sources: qualityView,
        resources: resourcesView,
        projects: projectsView,
      }[screen] || home
    )();
  const b = $("#refresh");
  b.disabled = state.progress.running;
  b.textContent = state.progress.running
    ? `${state.progress.step} (${state.progress.done}/${state.progress.total})`
    : "↻ Cập nhật ngay";
}
async function load(renderNow = true) {
  try {
    const r = await fetch("/api/state");
    if (!r.ok) throw Error("Không đọc được dữ liệu");
    state = await r.json();
    if (renderNow) render();
    if (state.progress.running) {
      clearTimeout(timer);
      timer = setTimeout(() => load(), 1800);
    }
  } catch (e) {
    toast(e.message);
  }
}
function toast(t) {
  $("#toast").textContent = t;
  $("#toast").classList.add("show");
  setTimeout(() => $("#toast").classList.remove("show"), 4500);
}
async function post(path, b = {}) {
  const r = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(b),
  });
  const d = await r.json();
  if (!r.ok) throw Error(d.error || "Không lưu được");
  return d;
}
$("#refresh").onclick = async () => {
  try {
    await post("/api/update");
    await load();
  } catch (e) {
    toast(e.message);
  }
};
window.addEventListener("hashchange", render);
document.addEventListener("submit", async (e) => {
  if (e.target.id !== "profile") return;
  e.preventDefault();
  const b = Object.fromEntries(new FormData(e.target));
  b.hours = Number(b.hours);
  b.budget = Number(b.budget);
  try {
    await post("/api/profile", b);
    await load();
    toast("Đã lưu hồ sơ và điều chỉnh kế hoạch.");
  } catch (e) {
    toast(e.message);
  }
});
document.addEventListener("change", async (e) => {
  if (e.target.dataset.week) {
    try {
      await post("/api/progress", {
        id: e.target.dataset.week,
        done: e.target.checked,
      });
      await load(false);
      toast("Đã lưu tiến độ trên máy.");
    } catch (err) {
      e.target.checked = !e.target.checked;
      toast(err.message);
    }
  }
});
document.addEventListener("input", (e) => {
  if (e.target.id === "search")
    $("#records").innerHTML = records(
      state.items
        .filter((i) =>
          (i.title + " " + i.excerpt)
            .toLowerCase()
            .includes(e.target.value.toLowerCase()),
        )
        .slice(0, 30),
    );
});
load();
