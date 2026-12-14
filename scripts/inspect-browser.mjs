const pages = await (await fetch("http://localhost:9222/json/list")).json();
const page = pages.find((entry) => entry.type === "page");
const socket = new WebSocket(page.webSocketDebuggerUrl);
let id = 0;

socket.onopen = () => {
  for (const method of ["Runtime.enable", "Log.enable", "Page.enable", "Network.enable"]) {
    socket.send(JSON.stringify({ id: ++id, method }));
  }
  setTimeout(() => {
    if (process.argv[2] === "current") return;
    socket.send(
      JSON.stringify({
        id: ++id,
        method: "Page.navigate",
        params: { url: process.argv[2] ?? "http://localhost:3000/reviewers/new" },
      }),
    );
  }, 300);
};

socket.onmessage = (event) => {
  const message = JSON.parse(event.data);
  if (
    ["Runtime.consoleAPICalled", "Runtime.exceptionThrown", "Log.entryAdded"].includes(
      message.method,
    )
  ) {
    console.log(JSON.stringify(message));
  }
  if (message.id && message.result?.result?.value) console.log(message.result.result.value);
};

const preparing = process.argv[3] === "prepare";
if (preparing) {
  setTimeout(() => {
    socket.send(
      JSON.stringify({
        id: ++id,
        method: "Runtime.evaluate",
        params: {
          expression:
            "[...document.querySelectorAll('button')].find(button => button.innerText.includes('Prepare local model'))?.click()",
        },
      }),
    );
  }, 3000);
  setInterval(() => {
    socket.send(
      JSON.stringify({
        id: ++id,
        method: "Runtime.evaluate",
        params: {
          expression: "document.body.innerText.slice(0,1200)",
          returnByValue: true,
        },
      }),
    );
  }, 15000);
}

setTimeout(() => {
  socket.send(
    JSON.stringify({
      id: ++id,
      method: "Runtime.evaluate",
      params: {
        expression:
          (!preparing && process.argv[3]) ||
          "JSON.stringify({className:document.documentElement.className,text:document.body.innerText,buttons:[...document.querySelectorAll('button')].map(x=>x.innerText)})",
        returnByValue: true,
      },
    }),
  );
}, 4000);
setTimeout(() => socket.close(), preparing ? 600000 : 5500);
