function cloudPanel() {
  const c = state.cloud || {};
  return `<section class="card"><div class="card-top"><h2>Cập nhật từ GitHub</h2>${tag(c.stale ? "Quá hạn / chưa có bản hợp lệ" : c.runStatus === "partial" ? "Cập nhật một phần" : "Dataset hợp lệ")}</div><p>Mốc dữ liệu công khai: ${date(c.generatedAt)}<br>App tải thành công: ${date(c.lastSuccess)}</p>${c.error ? `<p class="error">${esc(c.error)} · Giữ bản dữ liệu trước.</p>` : ""}<p class="muted">${esc(c.limit)} Hồ sơ, CV và tiến độ chỉ ở local.</p><div class="actions"><button id="cloud-sync" ${c.syncing ? "disabled" : ""}>Tải bản cập nhật công khai</button>${link("https://github.com/Noname000-Zero/cap-nhat-thoi-dai-moi/actions/workflows/collect.yml", "Xem lịch sử GitHub Actions")}</div></section>`;
}
function qualityView() {
  return (
    heading(
      "BẰNG CHỨNG ĐÃ KIỂM TRA",
      "Nguồn & chất lượng dữ liệu",
      "Phân biệt dữ liệu thu thập, nguồn tham chiếu và nguồn đang lỗi.",
    ) +
    cloudPanel() +
    `<div class="notice">Việt Nam: ${state.sourceQuality.find((s) => s.id === "bosch-vn")?.validCount || 0} tin gốc trong mẫu Bosch (một doanh nghiệp). Chưa đại diện cả thị trường. TopDev là báo cáo cũ; NICE/ENISA là khung kỹ năng, CISA là mối đe dọa. Không dùng chúng để tính số việc làm Việt Nam.</div><div class="source-list">${state.sourceQuality
      .map((s) => {
        const q = s.quality || {},
          good = q.status === "ok" ? q : s.lastGood || {},
          period = good.period;
        const stale =
          s.lastValidated &&
          Date.now() - +new Date(s.lastValidated) >
            Math.max(12, s.hours * 2) * 3600000;
        return `<article class="card"><div class="card-top"><h2>${esc(s.name)}</h2>${tag(s.status === "ok" ? (s.kind === "guidance" ? "Đã kiểm tra trang tham chiếu" : stale ? "Dữ liệu nguồn quá hạn" : "Dữ liệu đã kiểm tra") : s.status === "error" ? "Nguồn lỗi" : s.status === "reference" ? "Chỉ lưu liên kết" : "Chưa xác minh lại")}</div><p>${tag(s.region)} ${tag(kind[s.kind] || s.kind)}</p><p><b>Đơn vị:</b> ${esc(s.publisher)}<br>${link(s.home, "URL gốc")} · ${link(s.url, "Đầu thu thập")} · ${link(s.terms, "Điều kiện dùng")}</p><p><b>Ngày phát hành:</b> ${good.published ? date(good.published) : "Chưa xác minh; không thay bằng ngày tải"}<br><b>Kỳ dữ liệu:</b> ${period ? esc(period.start + " → " + period.end) + " · " + esc(period.meaning) : "Không có kỳ khảo sát; xem ngày gốc từng bản ghi"}<br><b>Lần lấy & kiểm tra thành công:</b> ${date(s.lastValidated)}</p><p><b>Số hợp lệ trong lần tốt gần nhất:</b> ${good.validCount ?? 0} · Đang lưu ${s.storedCount} bản ghi<br><b>Phương pháp:</b> ${esc(s.method)}</p>${q.error ? `<p class="error">${esc(q.error)} · dữ liệu cũ được giữ nguyên.</p>` : ""}<details><summary>Kiểm tra, giới hạn & nơi đang sử dụng</summary><p>${esc(s.policy)}</p>${good.version ? `<p>Phiên bản: ${esc(good.version)}</p>` : ""}${good.releaseNotice ? `<p>Thông báo nguồn: ${esc(good.releaseNotice)}</p>` : ""}${good.methodology ? `<p>${esc(good.methodology)}</p><p>${link(good.methodologyUrl || s.home, "Mở phần phương pháp")}</p>` : ""}${good.responseSha256 || good.documentSha256 ? `<p class="muted">SHA256: ${esc(good.documentSha256 || good.responseSha256)}</p>` : ""}<p>Nhận định: ${s.uses.length ? s.uses.map((t) => link("#skills", t.name)).join(" · ") : "Chưa dùng trong nhận định hiện hành."}</p><p>Dự báo: ${s.forecasts.length ? s.forecasts.map((f) => link("#forecasts", f.id.slice(0, 8) + " · hạn " + date(f.due))).join("<br>") : "Không tham gia dự báo định lượng."}</p>${evidence(state.items.filter((i) => i.source === s.id).slice(0, 12))}</details></article>`;
      })
      .join(
        "",
      )}</div><section class="card"><h2>Tra cứu bản ghi</h2><input id="search" type="search" placeholder="Tìm tiêu đề hoặc nội dung…" aria-label="Tìm bản ghi"><div id="records">${records(state.items.slice(0, 20))}</div></section>`
  );
}
function forecastPanel() {
  const e = state.forecastEvaluation;
  if (!e) return "";
  const obs = new Map(e.observations.map((o) => [o.id, o]));
  const revisions = new Map((e.evidence || []).map((r) => [r.id, r]));
  const groups = {};
  for (const f of e.forecasts) (groups[f.source] ??= []).push(f);
  return `<section>${heading("ĐỐI CHIẾU SAU KHI ĐỦ HẠN", "Kiểm chứng dự báo", "Lịch sử bất biến; chỉ dùng dữ liệu đã có tại thời điểm lập.")}<div class="stats"><div><strong>${e.matured}</strong><span>Dự báo đã đủ hạn</span></div><div><strong>${e.evaluated}</strong><span>Có quan sát để đánh giá</span></div><div><strong>${e.mae === null ? "—" : e.mae.toFixed(2)}</strong><span>MAE số tin · baseline ${e.baselineMae === null ? "chưa có" : e.baselineMae.toFixed(2)}</span></div></div><p class="notice">${esc(e.limitation)} ${e.evaluated === 0 ? "Chưa đủ dữ liệu để đánh giá độ chính xác." : ""}</p><p class="muted">Các mẫu khác doanh nghiệp/phạm vi không được gộp hoặc coi là mâu thuẫn. Khi có số liệu cùng chỉ tiêu, cùng phạm vi/kỳ nhưng bất đồng hoặc dữ liệu cùng nguồn biến động mạnh, mức tin cậy giữ thấp và cần đối chiếu bản gốc.</p>${Object.entries(
    groups,
  )
    .map(
      ([source, list]) =>
        `<details class="card"><summary>${esc(source)} · ${list.length} dự báo (7/28/90/180/365 ngày)</summary>${list
          .map((f) => {
            const result = e.evaluations.find((r) => r.id === f.id);
            return `<details><summary>#${f.id.slice(0, 8)} · ${f.horizonDays} ngày · ${esc(f.scope)}</summary>${f.currentDefinition === false ? '<p class="notice">Định nghĩa bộ lọc cũ (v2): đã phát hiện nhầm SoC chip/SOC an ninh. Giữ nguyên bản cũ để kiểm toán; không đánh giá bằng mẫu v3 đã sửa.</p>' : ""}<p><b>Mục tiêu:</b> ${esc(f.target)}<br>Lập: ${date(f.created)} · Hạn: ${date(f.due)}<br>Dự đoán: ${f.prediction.toFixed(2)} tin · Baseline giữ nguyên: ${f.baseline} tin<br>Phương pháp: ${esc(f.method)}</p><p>${esc(f.confidence)}</p>${f.disagreement ? `<p class="error">${esc(f.disagreement)} Giảm độ tin cậy; cần kiểm tra phạm vi.</p>` : ""}<p>${esc(f.assumptions)}</p><p>${esc(f.action)} ${link("#plan", "Việc học cụ thể")}</p><p>Đánh giá: ${result ? `Thực tế ${result.actual}; sai số tuyệt đối ${result.absoluteError.toFixed(2)}, baseline ${result.baselineError.toFixed(2)}` : f.due > state.time ? "Chưa đến hạn" : "Đủ hạn nhưng thiếu quan sát hợp lệ trong cửa sổ 12 giờ."}</p><details><summary>Dữ liệu đầu vào đã đóng băng (${f.inputIds.length} quan sát)</summary><p class="muted">Hash: ${esc(f.inputHash)}</p>${f.inputIds
              .map((id) => {
                const o = obs.get(id);
                return o
                  ? `<p>${date(o.observed)} · ${o.value} tin · ${esc(o.scope)}<br>${link(state.sourceQuality.find((s) => s.id === o.source)?.home || "#sources", "Mở nguồn gốc")}</p><details><summary>Bản ghi đầu vào đã lưu (${o.revisions.length})</summary>${o.revisions
                      .map((id) => {
                        const r = revisions.get(id);
                        return r
                          ? `<p>${link(r.record.url, r.record.title)}<br>${esc(r.record.excerpt)}<br><small>Quan sát: ${date(o.observed)}</small></p>`
                          : "<p>Không có bản ghi</p>";
                      })
                      .join("")}</details>`
                  : "<p>Thiếu quan sát</p>";
              })
              .join("")}</details></details>`;
          })
          .join("")}</details>`,
    )
    .join("")}</section>`;
}
document.addEventListener("click", async (e) => {
  if (!e.target.closest("#cloud-sync")) return;
  const b = e.target.closest("button");
  b.disabled = true;
  b.textContent = "Đang tải và kiểm tra…";
  try {
    await post("/api/sync");
    await load();
    toast("Đã kiểm tra và lưu dataset công khai. Hồ sơ cá nhân giữ nguyên.");
  } catch (err) {
    await load();
    toast(err.message);
  } finally {
    b.disabled = false;
  }
});
