import { PipecatClient } from "@pipecat-ai/client-js";
import { SmallWebRTCTransport } from "@pipecat-ai/small-webrtc-transport";
import "./style.css";

const $ = (selector) => document.querySelector(selector);
const audio = $("#bot-audio");
let client = null;
let generation = 0;
let phase = "idle";
let ready = false;
let muted = false;
let currentBot = null;
let activeSince = null;
let timer = null;
const pendingTexts = new Map();
const segments = new Map();

const phases = {
  idle: ["Sẵn sàng khi bạn muốn", "Kết nối để bật micro và bắt đầu."],
  connecting: ["Đang kết nối", "Cho phép micro khi trình duyệt yêu cầu."],
  ready: ["Mình đang lắng nghe", "Bạn có thể nói câu hỏi của mình."],
  listening: ["Đang nghe bạn nói", "Cứ nói trọn câu, mình đang nghe."],
  thinking: ["Đang tìm câu trả lời", "Mình đang xử lý câu hỏi của bạn."],
  speaking: ["Trợ lý đang trả lời", "Bạn có thể nói chen để hỏi câu khác."],
  muted: ["Micro đang tắt", "Bật micro để nói, hoặc nhập câu hỏi."],
  ended: [
    "Hẹn bạn ở câu hỏi tiếp theo",
    "Kết nối lại để bắt đầu một phiên mới.",
  ],
  error: ["Chưa thể kết nối", "Xem hướng dẫn bên dưới rồi thử lại."],
};

function setPhase(next) {
  phase = next;
  const [label, hint] = phases[next] || phases.idle;
  $("#voice-stage").dataset.phase = next;
  $("#phase-label").textContent = label;
  $("#phase-hint").textContent = hint;
  $("#thinking").hidden = next !== "thinking";
  const busy = client !== null;
  $("#connect-label").textContent =
    next === "connecting"
      ? "Hủy kết nối"
      : busy
        ? "Kết thúc hội thoại"
        : "Bắt đầu trò chuyện";
  $("#connect").dataset.active = String(busy);
  $("#connection-status").dataset.connected = String(ready);
  $("#connection-label").textContent = ready
    ? "Đã kết nối"
    : next === "connecting"
      ? "Đang kết nối"
      : "Chưa kết nối";
  $("#mute").disabled = !ready;
  $("#send").disabled = !ready || !$("#question").value.trim();
  $("#clear").disabled = !$("#messages").children.length || busy;
  $("#composer-hint").textContent = ready
    ? "Enter để gửi · Shift + Enter để xuống dòng"
    : "Kết nối để gửi câu hỏi. Chọn câu gợi ý để điền nhanh.";
  $("#voice-stage").style.setProperty("--bar-height", "12px");
}

function showError(message) {
  $("#error").textContent = message;
  $("#error").hidden = false;
}

function errorText(error) {
  const code =
    `${error?.name || ""} ${error?.type || ""} ${error?.error || ""} ${error?.message || ""} ${error?.data?.error || ""}`.toLowerCase();
  if (/notallowed|permission|denied/.test(code))
    return "Micro chưa được cho phép. Mở quyền của trang trong trình duyệt, cho phép micro rồi kết nối lại.";
  if (/notfound|device.*not|no.*device/.test(code))
    return "Chưa tìm thấy micro. Kiểm tra thiết bị âm thanh rồi thử lại.";
  if (/notreadable|trackstart/.test(code))
    return "Chưa mở được micro. Kiểm tra ứng dụng đang dùng thiết bị rồi thử lại.";
  return "Chưa kết nối được với trợ lý. Kiểm tra máy chủ đang chạy và mạng, rồi bấm bắt đầu để thử lại.";
}

function scrollDown() {
  const area = $("#scroll-area");
  if (
    area.scrollHeight - area.scrollTop - area.clientHeight < 240 ||
    phase === "thinking"
  )
    area.scrollTop = area.scrollHeight;
}

function addMessage(role, text = "") {
  const nearBottom =
    $("#scroll-area").scrollHeight -
      $("#scroll-area").scrollTop -
      $("#scroll-area").clientHeight <
    240;
  $("#empty-state").hidden = true;
  const node = document.createElement("article");
  node.className = `message ${role}`;
  const label = document.createElement("div");
  label.className = "message-label";
  const author = document.createElement("span");
  author.textContent = role === "user" ? "Bạn" : "Trợ lý";
  const time = document.createElement("time");
  time.className = "message-time";
  time.dateTime = new Date().toISOString();
  time.textContent = new Date().toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Ho_Chi_Minh",
  });
  label.append(author, time);
  const body = document.createElement("div");
  body.className = "message-body";
  body.textContent = text;
  node.append(label, body);
  $("#messages").append(node);
  if (nearBottom) $("#scroll-area").scrollTop = $("#scroll-area").scrollHeight;
  return { node, body, chunks: new Map() };
}

function botOutput(data) {
  if (!data.text || (data.spoken_status && data.spoken_status !== "new"))
    return;
  if (
    data.output_type &&
    !["sentence", "word", "text"].includes(data.output_type)
  )
    return;
  const key = data.segment_id;
  let message = key != null ? segments.get(key) : null;
  if (!message) {
    if (!currentBot) currentBot = addMessage("assistant");
    message = currentBot;
    if (key != null) segments.set(key, message);
  }
  message.chunks.set(key ?? Symbol(), data.text);
  message.body.textContent = [...message.chunks.values()]
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
  scrollDown();
}

function populateMics(mics) {
  const select = $("#microphone");
  const selected = client?.selectedMic?.deviceId || select.value;
  select.replaceChildren();
  mics.forEach((mic, index) => {
    const option = document.createElement("option");
    option.value = mic.deviceId;
    option.textContent = mic.label || `Micro ${index + 1}`;
    select.append(option);
  });
  if (mics.some((mic) => mic.deviceId === selected)) select.value = selected;
  select.disabled = !ready || !mics.length;
}

async function release(active, next = "ended") {
  const releaseGeneration = generation;
  ready = false;
  muted = false;
  clearInterval(timer);
  if (client === active) client = null;
  $("#microphone").disabled = true;
  $("#mute").textContent = "Tắt micro";
  $("#mute").setAttribute("aria-pressed", "false");
  $("#resume-audio").hidden = true;
  audio.pause();
  audio.srcObject?.getTracks().forEach((track) => track.stop());
  audio.srcObject = null;
  if (generation === releaseGeneration && client === null) setPhase(next);
  try {
    const tracks = active?.tracks()?.local;
    if (tracks) Object.values(tracks).forEach((track) => track?.stop());
    await Promise.race([
      active?.disconnect(),
      new Promise((resolve) => setTimeout(resolve, 3000)),
    ]);
  } catch {
    /* Device cleanup must not block returning to the disconnected UI. */
  }
}

async function start() {
  if (client) {
    generation++;
    const active = client;
    setPhase("ended");
    await release(active);
    return;
  }
  const attempt = ++generation;
  $("#error").hidden = true;
  $("#messages").replaceChildren();
  $("#empty-state").hidden = false;
  segments.clear();
  currentBot = null;
  pendingTexts.clear();
  $("#elapsed").textContent = "00:00";
  const live =
    (callback) =>
    (...args) => {
      if (attempt === generation) return callback(...args);
    };
  const active = new PipecatClient({
    transport: new SmallWebRTCTransport(),
    enableMic: true,
    enableCam: false,
    connectionTimeoutMs: 25000,
    callbacks: {
      onBotReady: live(() => {
        ready = true;
        activeSince = Date.now();
        timer = setInterval(() => {
          const seconds = Math.floor((Date.now() - activeSince) / 1000);
          $("#elapsed").textContent =
            `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
        }, 1000);
        setPhase("ready");
        active
          .getAllMics()
          .then(live(populateMics))
          .catch(() => {});
      }),
      onDisconnected: live(() => {
        generation++;
        release(active);
      }),
      onTransportStateChanged: live((state) => {
        if (state === "error") {
          showError(errorText({}));
          generation++;
          release(active, "error");
        }
      }),
      onError: live((error) => {
        showError(
          !ready
            ? errorText(error)
            : "Trợ lý gặp lỗi khi xử lý. Hãy thử lại hoặc kết nối một phiên mới.",
        );
        if (!ready || error?.data?.fatal) {
          generation++;
          release(active, "error");
        } else setPhase(muted ? "muted" : "ready");
      }),
      onDeviceError: live((error) => {
        showError(errorText(error));
        if (!ready) {
          generation++;
          release(active, "error");
        }
      }),
      onAvailableMicsUpdated: live(populateMics),
      onMicUpdated: live((mic) => {
        if (mic.deviceId) $("#microphone").value = mic.deviceId;
      }),
      onTrackStarted: live((track, participant) => {
        if (track.kind === "audio" && !participant?.local) {
          audio.srcObject = new MediaStream([track]);
          audio.play().catch(() => {
            $("#resume-audio").hidden = false;
            $(".device-settings").open = true;
            showError(
              "Trình duyệt chưa phát tiếng. Bấm “Bật tiếng trả lời” trong phần thiết bị âm thanh.",
            );
          });
        }
      }),
      onUserStartedSpeaking: live(() => setPhase("listening")),
      onUserStoppedSpeaking: live(() => setPhase("thinking")),
      onBotLlmStarted: live(() => {
        currentBot = null;
        if (phase !== "listening") setPhase("thinking");
      }),
      onBotStartedSpeaking: live(() => setPhase("speaking")),
      onBotStoppedSpeaking: live(() => {
        if (ready) setPhase(muted ? "muted" : "ready");
      }),
      onBotInterrupted: live(() => {
        if (currentBot && !currentBot.node.querySelector(".interrupted-note")) {
          const note = document.createElement("p");
          note.className = "interrupted-note";
          note.textContent = "Đã ngắt để nghe câu hỏi mới";
          currentBot.node.append(note);
        }
      }),
      onUserInput: live((data) => {
        if (
          !data.final ||
          !data.text?.trim() ||
          data.input_type === "backchannel"
        )
          return;
        if (data.input_type === "chat" && pendingTexts.get(data.text) > 0) {
          pendingTexts.set(data.text, pendingTexts.get(data.text) - 1);
          return;
        }
        addMessage("user", data.text);
        currentBot = null;
      }),
      onBotOutput: live(botOutput),
      onClientUserAudioLevel: live((level) => {
        if (phase === "listening" || (phase === "ready" && !muted))
          $("#voice-stage").style.setProperty(
            "--bar-height",
            `${8 + Math.min(1, level) * 14}px`,
          );
      }),
      onClientBotAudioLevel: live((level) => {
        if (phase === "speaking")
          $("#voice-stage").style.setProperty(
            "--bar-height",
            `${8 + Math.min(1, level) * 14}px`,
          );
      }),
    },
  });
  client = active;
  setPhase("connecting");
  try {
    await active.connect({
      endpoint: "/start",
      requestData: { transport: "webrtc", enableDefaultIceServers: true },
      timeout: 20000,
    });
  } catch (error) {
    if (attempt !== generation) return;
    showError(errorText(error));
    generation++;
    await release(active, "error");
  }
}

$("#connect").addEventListener("click", () =>
  start().catch(() =>
    showError("Chưa thể mở thiết bị âm thanh. Hãy thử kết nối lại."),
  ),
);
$("#mute").addEventListener("click", () => {
  if (!client || !ready) return;
  muted = !muted;
  client.enableMic(!muted);
  $("#mute").textContent = muted ? "Bật micro" : "Tắt micro";
  $("#mute").setAttribute("aria-pressed", String(muted));
  if (phase !== "speaking" && phase !== "thinking")
    setPhase(muted ? "muted" : "ready");
});
$("#microphone").addEventListener("change", async (event) => {
  if (!client || !ready) return;
  try {
    await client.updateMic(event.target.value);
    $("#error").hidden = true;
  } catch {
    showError("Chưa chuyển được micro. Kiểm tra thiết bị rồi chọn lại.");
  }
});
$("#resume-audio").addEventListener("click", async () => {
  try {
    await audio.play();
    $("#resume-audio").hidden = true;
  } catch {
    showError(
      "Trình duyệt chưa phát được âm thanh. Hãy kiểm tra loa và quyền phát tiếng.",
    );
  }
});
$("#clear").addEventListener("click", () => {
  if (client) return;
  $("#messages").replaceChildren();
  $("#empty-state").hidden = false;
  currentBot = null;
  segments.clear();
  setPhase("idle");
});
$("#question").addEventListener("input", () => {
  $("#question").style.height = "auto";
  $("#question").style.height =
    `${Math.min(120, $("#question").scrollHeight)}px`;
  $("#send").disabled = !ready || !$("#question").value.trim();
});
$("#question").addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    $("#composer").requestSubmit();
  }
});
$("#composer").addEventListener("submit", async (event) => {
  event.preventDefault();
  const text = $("#question").value.trim();
  if (!client || !ready || !text) return;
  const active = client;
  const attempt = generation;
  $("#send").disabled = true;
  try {
    pendingTexts.set(text, (pendingTexts.get(text) || 0) + 1);
    await active.sendText(text, { run_immediately: true });
    if (attempt !== generation) return;
    addMessage("user", text);
    currentBot = null;
    if ($("#question").value.trim() === text) {
      $("#question").value = "";
      $("#question").style.height = "auto";
    }
    setPhase("thinking");
  } catch {
    if (attempt !== generation) return;
    pendingTexts.set(text, Math.max(0, (pendingTexts.get(text) || 1) - 1));
    showError(
      "Chưa gửi được câu hỏi. Nội dung vẫn được giữ lại để bạn thử lại.",
    );
  } finally {
    if (attempt === generation)
      $("#send").disabled = !ready || !$("#question").value.trim();
  }
});

async function loadInfo() {
  try {
    const response = await fetch("/app-config");
    if (!response.ok) throw new Error();
    const info = await response.json();
    if (info.name) {
      $(".intro h1").textContent = info.name;
      document.title = `${info.name} · Hỏi đáp tiếng Việt`;
    }
    $("#scope").textContent =
      `${info.knowledge_count} mục hỏi đáp trong tài liệu`;
    info.suggestions.slice(0, 3).forEach((text) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "suggestion";
      button.textContent = text;
      button.addEventListener("click", () => {
        $("#question").value = text;
        $("#question").dispatchEvent(new Event("input"));
        $("#question").focus();
      });
      $("#suggestions").append(button);
    });
  } catch {
    $("#scope").textContent = "Chưa tải được bộ hỏi đáp";
    showError(
      "Chưa tải được thông tin trợ lý. Kiểm tra máy chủ rồi tải lại trang.",
    );
  }
}

window.addEventListener("pagehide", () => {
  generation++;
  clearInterval(timer);
  if (client) {
    client.enableMic(false);
    client.disconnect().catch(() => {});
  }
});
setPhase("idle");
loadInfo();
