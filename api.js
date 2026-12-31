/* Gọi Apps Script. THU = true khi mở link chạy thử (?thu=1). */
var THU = new URLSearchParams(location.search).get('thu') === '1';
var LOI_MANG = 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.';
function cho(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }

/** Gửi một lần. Ném { mang: true } nếu không nhận được câu trả lời, hoặc { chu } nếu máy chủ báo lỗi. */
function goiMotLan(thu, ten, a) {
  if (!/^https:\/\/|^http:\/\/localhost/.test(window.API_URL)) return Promise.reject({ chu: 'Chưa dán link Apps Script vào file config.js.' });
  return fetch(window.API_URL, { method: 'POST', body: JSON.stringify({ f: ten, a: a, thu: thu }) })
    .then(function (r) { return r.json(); })
    .catch(function () { throw { mang: true, chu: LOI_MANG }; })
    .then(function (r) { if (r.e) throw { chu: r.e }; return r.v; });
}
/** Tự gọi lại khi máy chủ bận. Lỗi mạng chỉ gọi lại với các hàm đọc, vì gọi lại không gây hại. */
var HAM_DOC = /^(thongTin|dangNhap|qtDangNhap|qtTai|qtXuat)$/;
function goiChiTiet(thu, ten, a) {
  var lan = 0;
  function chay() {
    return goiMotLan(thu, ten, a).catch(function (e) {
      var ban = e.chu === 'MAY_BAN';
      if ((ban || (e.mang && HAM_DOC.test(ten))) && ++lan < 5) return cho(700 * lan + Math.random() * 1500).then(chay);
      if (ban) e.chu = 'Đang có nhiều người gửi cùng lúc. Đợi vài giây rồi bấm lại.';
      throw e;
    });
  }
  return chay();
}
function goi(ten) {
  return goiChiTiet(THU, ten, [].slice.call(arguments, 1)).catch(function (e) { throw e.chu || String(e); });
}
/** Gửi phiếu. Nếu mất mạng giữa chừng thì hỏi lại máy chủ xem phiếu đã được ghi chưa. */
function guiPhieuChac(thu, id, ma, chon) {
  function daGhi(e) {
    return goiChiTiet(thu, 'dangNhap', [id, ma]).then(function (r) { if (r.daBau) return { ketThuc: r.ketThuc, bayGio: r.bayGio }; throw e; }, function () { throw e; });
  }
  return goiChiTiet(thu, 'guiPhieu', [id, ma, chon]).catch(function (e) {
    if (!e.mang) throw e;
    return cho(1500).then(function () { return daGhi(e); });
  });
}
