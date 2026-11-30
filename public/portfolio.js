let editingProject = null;
let projectDirty = false;
const projectFields = {
  name: "Tên dự án",
  period: "Thời gian",
  audience: "Người dùng mục tiêu",
  description: "Mô tả dự án",
  teamSize: "Quy mô nhóm",
  role: "Vai trò của tôi",
  contribution: "Đóng góp cá nhân của tôi",
  technologies: "Công nghệ",
  results: "Kết quả dự án",
  artifacts: "Sản phẩm / ghi chú / đường dẫn tệp",
  evidence: "Liên kết bằng chứng (mỗi dòng một URL)",
};
function resourceLinks(list = []) {
  return list.length
    ? `<ul class="evidence">${list.map((r) => `<li>${link(r.url, r.name)}<p>${esc(r.use)}</p><small>${esc(r.pricing)} · Khảo sát ${esc(r.verifiedAt)}</small></li>`).join("")}</ul>`
    : empty("Chưa có tài nguyên đã xác minh phù hợp trong thư viện bổ sung.");
}
function resourcesView() {
  return (
    heading(
      "CHỌN TÀI LIỆU, RỒI THỰC HÀNH",
      "Thư viện tài nguyên học",
      "Tài nguyên học được giữ riêng với bằng chứng nhu cầu thị trường.",
    ) +
    `<p class="notice">Khảo sát phần công khai ngày 30/11/2026. Trình độ phù hợp là gợi ý biên tập; giá và quyền truy cập có thể thay đổi. Không tự mua khóa học hay đăng nhập tài khoản.</p><div class="source-list">${state.resources.map((r) => `<article class="card resource-card"><div class="card-top"><h2>${link(r.url, r.name)}</h2>${tag(r.status === "verified" ? "Đã xác minh phần công khai" : r.status === "limited" ? "Xác minh hạn chế" : "Chưa xác minh")}</div><p>${esc(r.topics || "Chưa xác minh")}</p><p><b>Phù hợp:</b> ${esc(r.level || "Chưa xác minh")}</p><p><b>Thực hành:</b> ${esc(r.practice || "Chưa xác minh")}</p><p><b>Chi phí:</b> ${esc(r.pricing || "Chưa xác minh")}</p><details><summary>Quyền truy cập, khảo sát & cách dùng</summary><p>${esc(r.access || "Chưa xác minh")}</p><p>${esc(r.observed || "Chưa xác minh")}</p><p>${esc(r.use)}</p><small>Ngày khảo sát: ${esc(r.verifiedAt || "Chưa xác minh")}</small><p>${r.surveyUrls.map((u) => link(u, "Trang đã khảo sát")).join("<br>")}</p>${r.tracks.length ? `<p>Liên quan: ${r.tracks.map((id) => esc(state.analysis.find((t) => t.id === id)?.name || id)).join(", ")}</p>` : "<p>Chưa gắn tự động vào kế hoạch vì chưa kiểm tra được bài học.</p>"}</details></article>`).join("")}</div>`
  );
}
function projectsView() {
  const p = editingProject;
  return (
    heading(
      "GIỮ BẰNG CHỨNG CHO ĐIỀU MÌNH ĐÃ LÀM",
      "Hồ sơ dự án & CV",
      "Lưu phần việc thật, xem và chỉnh đoạn CV trước khi sao chép.",
    ) +
    `<div class="section-head"><p class="muted">${state.projects.length} hồ sơ lưu riêng trên máy. Không dùng mục tiêu bài học làm kinh nghiệm đã hoàn thành.</p><button id="new-project">Thêm dự án</button></div>${p ? projectForm(p) : ""}<div class="project-list">${state.projects.map(projectCard).join("") || empty("Chưa có hồ sơ. Thêm dự án hoặc bấm “Lưu sản phẩm & bằng chứng” trong kế hoạch học.")}</div>`
  );
}
function projectForm(p) {
  return `<section class="card" id="project-editor"><h2>${p.id ? "Sửa hồ sơ" : "Ghi lại sản phẩm đã làm"}</h2>${p.linkedWeekId ? `<p class="notice">Liên kết với bài ${esc(p.linkedWeekId)}. Chỉ điền những việc Hà thực sự đã làm; chưa có đóng góp nào được tự nhận từ bài học.</p>` : ""}<form id="project-form"><div class="form-grid">${Object.entries(
    projectFields,
  )
    .map(
      ([k, label]) =>
        `<label>${label}${["description", "contribution", "results", "artifacts", "evidence"].includes(k) ? `<textarea name="${k}" rows="3" maxlength="${k === "evidence" ? 40000 : 4000}">${esc(k === "evidence" ? (p.evidence || []).join("\n") : p[k] || "")}</textarea>` : `<input name="${k}" ${k === "teamSize" ? 'type="number" min="1" max="10000"' : 'maxlength="4000"'} value="${esc(p[k] ?? "")}">`}</label>`,
    )
    .join(
      "",
    )}</div><p class="muted">Thiếu thông tin thì để trống. Sản phẩm có thể là ghi chú hoặc đường dẫn tệp; app lưu tham chiếu, không tự tải tệp lên. Kết quả dự án và đóng góp cá nhân được trình bày riêng.</p><label class="check"><input name="confirmed" type="checkbox" ${p.confirmed ? "checked" : ""}> Tôi xác nhận thông tin đã nhập là đúng và phần đóng góp nêu trên là của tôi.</label><div class="actions"><button type="submit">Lưu hồ sơ & soạn CV</button><button type="button" id="cancel-project" class="secondary">Đóng biểu mẫu</button></div><p class="muted">Có thể lưu bản nháp khi chưa xác nhận. Soạn CV cần ít nhất tên dự án và đóng góp cá nhân đã xác nhận.</p></form></section>`;
}
function projectCard(p) {
  return `<article class="card project-card" data-project-id="${esc(p.id)}"><div class="card-top"><h2>${esc(p.name || "Dự án chưa đặt tên")}</h2><button class="secondary" data-edit-project="${esc(p.id)}">Sửa hồ sơ</button></div><p>${tag(p.confirmed ? "Đã xác nhận" : "Bản nháp")}${p.linkedWeekId ? " " + tag("Bài " + p.linkedWeekId) : ""}</p><details><summary>Thông tin dự án & phần cần bổ sung</summary>${Object.entries(
    projectFields,
  )
    .map(
      ([k, label]) =>
        `<p><b>${esc(label)}:</b> ${k === "evidence" ? p.evidence.map((u) => link(u, u)).join("<br>") || "Chưa bổ sung" : esc(p[k] ?? "") || "Chưa bổ sung"}</p>`,
    )
    .join(
      "",
    )}<p class="notice">${p.missing.length ? "Còn thiếu: " + esc(p.missing.join(", ")) + "." : "Đã nhập các trường hồ sơ."}</p><small>Lưu: ${date(p.updatedAt)}${p.confirmedAt ? " · Xác nhận: " + date(p.confirmedAt) : ""}</small></details><label>Nội dung CV<textarea class="cv-text" rows="5" ${!p.confirmed ? "disabled" : ""} aria-label="Nội dung CV của ${esc(p.name || "dự án")}">${esc(p.cvText)}</textarea></label>${!p.confirmed ? '<p class="muted">Chưa soạn CV: hãy bổ sung và xác nhận phần việc thật.</p>' : `<div class="actions"><button class="secondary" data-save-cv="${esc(p.id)}">Lưu bản CV tôi đã kiểm tra</button><button data-copy-cv="${esc(p.id)}">Sao chép CV</button></div><small>Phần kết quả là kết quả dự án được Hà nhập, không tự quy toàn bộ thành đóng góp cá nhân. Chỉ sao chép khi nội dung còn đúng.</small>`}</article>`;
}
function showEditor(p) {
  editingProject = p;
  projectDirty = false;
  if (location.hash !== "#projects") location.hash = "#projects";
  else render();
  setTimeout(
    () =>
      document
        .querySelector("#project-editor")
        ?.scrollIntoView({ behavior: "smooth", block: "start" }),
    20,
  );
}
document.addEventListener("click", async (e) => {
  const button = e.target.closest("button");
  if (!button) return;
  if (button.dataset.capture) {
    showEditor({ linkedWeekId: button.dataset.capture });
    return;
  }
  if (button.id === "new-project") {
    showEditor({ linkedWeekId: "" });
    return;
  }
  if (button.id === "cancel-project") {
    editingProject = null;
    projectDirty = false;
    render();
    return;
  }
  if (button.dataset.editProject) {
    showEditor({
      ...state.projects.find((p) => p.id === button.dataset.editProject),
    });
    return;
  }
  if (button.dataset.copyCv) {
    const text = button.closest(".project-card").querySelector(".cv-text");
    try {
      await navigator.clipboard.writeText(text.value);
      toast("Đã sao chép nội dung CV.");
    } catch {
      text.focus();
      text.select();
      toast("Đã chọn nội dung. Nhấn Ctrl+C để sao chép.");
    }
    return;
  }
  if (button.dataset.saveCv) {
    const card = button.closest(".project-card"),
      p = state.projects.find((p) => p.id === button.dataset.saveCv);
    try {
      await post("/api/projects", {
        ...p,
        cvText: card.querySelector(".cv-text").value,
        confirmed: true,
      });
      await load();
      toast("Đã lưu bản CV Hà xác nhận.");
    } catch (err) {
      toast(err.message);
    }
  }
});
document.addEventListener("input", (e) => {
  if (e.target.closest("#project-form")) {
    projectDirty = true;
    if (e.target.name !== "confirmed")
      e.target.form.elements.confirmed.checked = false;
  }
});
document.addEventListener("submit", async (e) => {
  if (e.target.id !== "project-form") return;
  e.preventDefault();
  const form = e.target;
  const b = Object.fromEntries(new FormData(form));
  b.teamSize = b.teamSize.trim() ? Number(b.teamSize) : null;
  b.evidence = b.evidence
    .split(/\r?\n/)
    .map((x) => x.trim())
    .filter(Boolean);
  b.confirmed = form.elements.confirmed.checked;
  b.linkedWeekId = editingProject.linkedWeekId || "";
  if (editingProject.id) b.id = editingProject.id;
  try {
    const result = await post("/api/projects", b);
    editingProject = null;
    projectDirty = false;
    await load();
    document
      .querySelector(`[data-project-id="${result.project.id}"]`)
      ?.scrollIntoView({ block: "center" });
    toast(
      b.confirmed
        ? "Đã lưu hồ sơ và soạn CV từ thông tin xác nhận."
        : "Đã lưu bản nháp; chưa soạn CV.",
    );
  } catch (err) {
    toast(err.message);
  }
});
