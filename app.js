const seed = {
  staff: [
    { id: "24343", name: "ホンハイ", phone: "", role: "アルバイト" },
    { id: "24301", name: "タィンフェン", phone: "", role: "アルバイト" },
    { id: "24341", name: "ガ", phone: "", role: "アルバイト" },
    { id: "24428", name: "ラン", phone: "", role: "アルバイト" },
    { id: "23335", name: "グエット", phone: "", role: "アルバイト" }
  ],
  shift: [],
  result: []
};

// データ取得
function getData(key) {
  const saved = localStorage.getItem("sm_" + key);

  if (saved === null) {
    localStorage.setItem("sm_" + key, JSON.stringify(seed[key]));
    return [...seed[key]];
  }

  try {
    return JSON.parse(saved);
  } catch (error) {
    return [...seed[key]];
  }
}

// データ保存
function saveData(key, data) {
  localStorage.setItem("sm_" + key, JSON.stringify(data));
}

// 画面切り替え
function showView(view, button) {
  document.querySelectorAll(".view").forEach(section => {
    section.classList.add("hidden");
  });

  const target = document.getElementById("view-" + view);
  if (target) {
    target.classList.remove("hidden");
  }

  document.querySelectorAll(".function-nav button").forEach(btn => {
    btn.classList.toggle("active", btn === button);
  });

  renderAll();
}

// HTMLエスケープ
function esc(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[char])
  );
}

// テーブル表示
function fillTable(tableId, key, editMode = false) {
  const table = document.querySelector("#" + tableId + " tbody");
  if (!table) return;

  const data = getData(key);

  if (data.length === 0) {
    const colCount = editMode ? (key === "shift" ? 6 : 5) : (key === "shift" ? 5 : 4);
    table.innerHTML = `<tr><td colspan="${colCount}">データがありません。</td></tr>`;
    return;
  }

  table.innerHTML = data.map(record => {
    let values = [];

    if (key === "staff") {
      values = [record.id, record.name, record.phone, record.role];
    }

    if (key === "shift") {
      values = [record.id, record.name, record.date, record.start, record.end];
    }

    if (key === "result") {
      values = [record.id, record.name, record.date, record.hours + " 時間"];
    }

    const action = editMode
      ? `<td><button type="button" class="small" onclick="selectRecord('${key}','${esc(record.id)}')">選択</button></td>`
      : "";

    return `
      <tr>
        ${values.map(value => `<td>${esc(value)}</td>`).join("")}
        ${action}
      </tr>
    `;
  }).join("");
}

// 全データ表示
function renderAll() {
  fillTable("staff-table", "staff");
  fillTable("staff-edit-table", "staff", true);

  fillTable("shift-table", "shift");
  fillTable("shift-edit-table", "shift", true);

  fillTable("result-table", "result");
  fillTable("result-edit-table", "result", true);

  renderMonthly();
  updateHomeCounts();
}

// データ追加
function addRecord(event, key) {
  event.preventDefault();

  const form = event.target;
  const data = Object.fromEntries(new FormData(form).entries());
  const records = getData(key);

  const prefix = {
    staff: "ST",
    shift: "SH",
    result: "WK"
  };

  data.id = prefix[key] + Date.now();
  data.name = data.name.trim();

  if (key === "result") {
    data.hours = Number(data.hours);
  }

  if (key === "staff") {
    const duplicate = records.some(record => record.name === data.name);
    if (duplicate) {
      alert("このスタッフは既に登録されています。");
      return;
    }
  }

  if (key === "shift" || key === "result") {
    if (!data.date) {
      alert("勤務日を入力してください。");
      return;
    }
  }

  if (key === "shift" && data.end <= data.start) {
    alert("終了時間を正しく入力してください。");
    return;
  }

  records.push(data);
  saveData(key, records);

  form.reset();
  renderAll();

  alert("登録しました。");

  const listButton = document.querySelector('[data-view="list"]');
  showView("list", listButton);
}

// データ選択 (Đã sửa: Lưu ID gốc vào dataset.oldId)
function selectRecord(key, id) {
  const records = getData(key);
  const record = records.find(item => item.id === id);
  if (!record) return;

  const form = document.getElementById(key + "-update-form");
  if (!form) return;

  // Lưu giữ ID ban đầu trước khi người dùng sửa
  form.dataset.oldId = record.id;

  if (form.elements["id"]) {
    form.elements["id"].value = record.id;
  }

  Object.keys(record).forEach(field => {
    if (form.elements[field]) {
      form.elements[field].value = record[field];
    }
  });

  const editArea = document.getElementById(key + "-edit-form");
  if (editArea) {
    editArea.classList.remove("hidden");
    editArea.scrollIntoView({
      behavior: "smooth",
      block: "center"
    });
  }
}

// データ更新 (Đã sửa: Tìm theo oldId và kiểm tra trùng ID mới)
function updateRecord(event, key) {
  event.preventDefault();

  const form = event.target;
  const data = Object.fromEntries(new FormData(form).entries());
  data.id = data.id.trim();
  data.name = data.name.trim();

  if (!data.id) {
    alert("IDを入力してください。");
    return;
  }

  const oldId = form.dataset.oldId || data.id;
  const records = getData(key);
  const index = records.findIndex(record => record.id === oldId);

  if (index === -1) {
    alert("データが見つかりません。");
    return;
  }

  // Kiểm tra nếu người dùng đổi sang ID mới thì có bị trùng với dòng khác không
  if (data.id !== oldId) {
    const idDuplicate = records.some(record => record.id === data.id);
    if (idDuplicate) {
      alert("このIDは既に使用されています。別のIDを入力してください。");
      return;
    }
  }

  if (key === "staff") {
    const duplicate = records.some(
      record => record.name === data.name && record.id !== oldId
    );
    if (duplicate) {
      alert("このスタッフ名は既に登録されています。");
      return;
    }
  }

  if (key === "result") {
    data.hours = Number(data.hours);
  }

  if (key === "shift" && data.end <= data.start) {
    alert("終了時間を正しく入力してください。");
    return;
  }

  records[index] = {
    ...records[index],
    ...data
  };

  saveData(key, records);
  renderAll();
  cancelEdit(key);

  alert("更新しました。");
}

// 選択したデータ削除 (Đã sửa: Xóa theo oldId đề phòng người dùng đang gõ dở ID mới rồi bấm Xóa)
function deleteSelected(key) {
  const form = document.getElementById(key + "-update-form");
  if (!form) return;

  const id = form.dataset.oldId || (form.elements["id"] ? form.elements["id"].value : "");
  if (!id) {
    alert("削除するデータを選択してください。");
    return;
  }

  if (deleteRecord(key, id)) {
    cancelEdit(key);
  }
}

// データ削除
function deleteRecord(key, id) {
  const answer = confirm("この情報を削除してもよろしいですか？");
  if (!answer) return false;

  const records = getData(key);
  const newRecords = records.filter(record => record.id !== id);

  saveData(key, newRecords);
  renderAll();

  alert("削除しました。");
  return true;
}

// 編集キャンセル
function cancelEdit(key) {
  const form = document.getElementById(key + "-update-form");
  if (form) {
    delete form.dataset.oldId;
    form.reset();
  }

  const editArea = document.getElementById(key + "-edit-form");
  if (editArea) {
    editArea.classList.add("hidden");
  }
}

// 名前検索
function filterRows(input, tableId) {
  const keyword = input.value.toLowerCase();
  const rows = document.querySelectorAll("#" + tableId + " tbody tr");

  rows.forEach(row => {
    const text = row.innerText.toLowerCase();
    row.style.display = text.includes(keyword) ? "" : "none";
  });
}

// 月別集計
function renderMonthly() {
  const table = document.querySelector("#monthly-table tbody");
  if (!table) return;

  const monthInput = document.getElementById("month-filter");
  if (monthInput && !monthInput.value) {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    monthInput.value = `${yyyy}-${mm}`;
  }

  const month = monthInput ? monthInput.value : "2026-11";
  const records = getData("result");
  const summary = {};

  records
    .filter(record => record.date.startsWith(month))
    .forEach(record => {
      if (!summary[record.name]) {
        summary[record.name] = {
          days: 0,
          hours: 0
        };
      }

      summary[record.name].days++;
      summary[record.name].hours += Number(record.hours);
    });

  const names = Object.keys(summary);

  if (names.length === 0) {
    table.innerHTML = `
      <tr>
        <td colspan="3">該当データがありません。</td>
      </tr>
    `;
    return;
  }

  table.innerHTML = names.map(name => {
    const item = summary[name];

    return `
      <tr>
        <td>${esc(name)}</td>
        <td>${item.days} 日</td>
        <td>${item.hours} 時間</td>
      </tr>
    `;
  }).join("");
}

// ホーム統計
function updateHomeCounts() {
  const staff = getData("staff");
  const shifts = getData("shift");
  const results = getData("result");

  const staffCount = document.getElementById("home-staff-count");
  const shiftCount = document.getElementById("home-shift-count");
  const resultCount = document.getElementById("home-result-count");

  if (staffCount) staffCount.textContent = staff.length;
  if (shiftCount) shiftCount.textContent = shifts.length;
  if (resultCount) resultCount.textContent = results.length;
}

// システム起動
document.addEventListener("DOMContentLoaded", function () {
  renderAll();
});